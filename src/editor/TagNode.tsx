import { Node, mergeAttributes } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { incidentTypes } from '../config/incidentTypes';

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function TagView({ node, updateAttributes }: NodeViewProps) {
  const { kind, label, iso } = node.attrs as { kind: 'tipo' | 'tiempo'; label?: string; iso?: string };
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(label ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = kind === 'tipo' ? !label : !iso;

  useEffect(() => {
    if (kind === 'tipo' && !label) setOpen(true);
  }, [kind, label]);

  useEffect(() => {
    if (open && kind === 'tipo') inputRef.current?.focus();
  }, [open, kind]);

  function changeType(value: string) {
    const type = incidentTypes.find((item) => item.id === value);
    if (type) { setQuery(type.label); updateAttributes({ id: type.id, label: type.label }); }
  }

  function changeCustomType(value: string) {
    setQuery(value);
    updateAttributes({ id: value.trim().toLowerCase().replace(/\s+/g, '-'), label: value });
  }

  // Normalize accents and use a small fuzzy matcher so typing does not require exact spelling.
  const matchingTypes = incidentTypes
    .map((type) => ({ type, score: fuzzyScore(query, type.label) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.type);

  return (
    <NodeViewWrapper as="span" className={`tag-wrap ${isEmpty ? 'tag-empty' : ''}`}>
      {kind === 'tipo' && open ? (
        <span className="tag-chip tag-chip-editing" contentEditable={false}>
          <span className="tag-prefix">/{kind}</span>
          <input ref={inputRef} value={query} placeholder="escribe un tipo…" onChange={(event) => changeCustomType(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }} onBlur={() => window.setTimeout(() => setOpen(false), 150)} />
        </span>
      ) : (
        <button type="button" className="tag-chip" contentEditable={false} onClick={() => setOpen((value) => !value)}>
          <span className="tag-prefix">/{kind}</span> {kind === 'tipo' ? (label || 'elige un tipo') : (iso ? new Date(iso).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' }) : 'elige fecha y hora')}
        </button>
      )}
      {open && (
        <span className="tag-popover" contentEditable={false}>
          {kind === 'tipo' ? (
            <span className="tag-suggestions">
              <small>{query ? 'Coincidencias' : 'Tipos sugeridos'}</small>
              {matchingTypes.map((type) => <button type="button" key={type.id} onMouseDown={(event) => { event.preventDefault(); changeType(type.id); setOpen(false); }}>{type.label}</button>)}
              {!matchingTypes.length && query && <em>Se guardará como tipo personalizado</em>}
            </span>
          ) : (
            <input autoFocus type="datetime-local" value={iso ? toLocalInput(iso) : ''} onChange={(event) => updateAttributes({ iso: new Date(event.target.value).toISOString() })} onBlur={() => setOpen(false)} />
          )}
        </span>
      )}
    </NodeViewWrapper>
  );
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function fuzzyScore(query: string, candidate: string): number {
  const needle = normalize(query);
  const haystack = normalize(candidate);
  if (!needle) return 1;
  if (haystack.includes(needle)) return 100 - haystack.indexOf(needle);

  // A subsequence handles useful shorthand such as "rudo" -> "ruido".
  let cursor = 0;
  let gaps = 0;
  for (const character of needle) {
    const found = haystack.indexOf(character, cursor);
    if (found === -1) return 0;
    gaps += found - cursor;
    cursor = found + 1;
  }
  const distance = levenshtein(needle, haystack);
  const maxDistance = Math.max(1, Math.floor(needle.length * 0.35));
  if (distance <= maxDistance) return 60 - distance;
  return Math.max(2, 50 - gaps);
}

function levenshtein(first: string, second: string): number {
  const previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= second.length; column += 1) {
      const saved = previous[column];
      previous[column] = first[row - 1] === second[column - 1]
        ? diagonal
        : Math.min(previous[column] + 1, previous[column - 1] + 1, diagonal + 1);
      diagonal = saved;
    }
  }
  return previous[second.length];
}

export const TagNode = Node.create({
  name: 'tag',
  inline: true,
  group: 'inline',
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      kind: { default: 'tipo' }, id: { default: '' }, label: { default: '' }, iso: { default: '' },
    };
  },
  parseHTML() { return [{ tag: 'span[data-tag-kind]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', mergeAttributes(HTMLAttributes, { 'data-tag-kind': HTMLAttributes.kind }), `/${HTMLAttributes.kind}`]; },
  addNodeView() { return ReactNodeViewRenderer(TagView); },
});
