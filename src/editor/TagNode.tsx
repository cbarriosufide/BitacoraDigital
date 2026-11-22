import { Node, mergeAttributes } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { incidentTypes } from '../config/incidentTypes';
import { districts } from '../config/districts';

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function tagIcon(kind: 'tipo' | 'tiempo' | 'ubicacion'): string {
  return kind === 'ubicacion' ? '⌖' : kind === 'tiempo' ? '◷' : '◆';
}

function TagView({ node, updateAttributes }: NodeViewProps) {
  const { kind, label, iso, district, area } = node.attrs as { kind: 'tipo' | 'tiempo' | 'ubicacion'; label?: string; iso?: string; district?: string; area?: string };
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(kind === 'ubicacion' ? area ?? '' : label ?? '');
  const [highlightedLocationIndex, setHighlightedLocationIndex] = useState(0);
  const [highlightedTypeIndex, setHighlightedTypeIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = kind === 'tipo' ? !label : kind === 'tiempo' ? !iso : !district;

  useEffect(() => {
    if ((kind === 'tipo' && !label) || (kind === 'ubicacion' && !district)) setOpen(true);
  }, [kind, label, district]);

  useEffect(() => {
    if (open && (kind === 'tipo' || kind === 'ubicacion')) inputRef.current?.focus();
  }, [open, kind]);

  useEffect(() => { setHighlightedLocationIndex(0); }, [query, district]);
  useEffect(() => { setHighlightedTypeIndex(0); }, [query]);

  function changeType(value: string) {
    const type = incidentTypes.find((item) => item.id === value);
    if (type) { setQuery(type.label); updateAttributes({ id: type.id, label: type.label }); }
  }

  function changeCustomType(value: string) {
    setQuery(value);
    updateAttributes({ id: value.trim().toLowerCase().replace(/\s+/g, '-'), label: value });
  }

  function selectDistrict(value: string) {
    updateAttributes({ district: value, area: '' });
    setQuery('');
  }

  function selectArea(value: string) {
    updateAttributes({ area: value });
    setQuery(value);
    setOpen(false);
  }

  // Normalize accents and use a small fuzzy matcher so typing does not require exact spelling.
  const matchingTypes = incidentTypes
    .map((type) => ({ type, score: fuzzyScore(query, type.label) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.type);
  const selectedDistrict = districts.find((item) => item.name === district);
  const matchingDistricts = districts
    .map((item) => ({ item, score: fuzzyScore(query, item.name) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.item);
  const matchingAreas = selectedDistrict?.areas
    .map((item) => ({ item, score: fuzzyScore(query, item) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.item) ?? [];
  const locationOptions: Array<{ label: string; district?: string; area?: string; useDistrict?: boolean }> = !district
    ? matchingDistricts.map((item) => ({ label: item.name, district: item.name }))
    : [{ label: `Usar solo ${district}`, useDistrict: true }, ...matchingAreas.map((item) => ({ label: item, area: item }))];

  function chooseLocationOption(index: number) {
    const option = locationOptions[index];
    if (!option) return;
    if (option.district) selectDistrict(option.district);
    else if (option.useDistrict) { updateAttributes({ area: '' }); setQuery(''); setOpen(false); }
    else if (option.area) selectArea(option.area);
  }

  function chooseTypeOption(index: number) {
    const type = matchingTypes[index];
    if (type) { changeType(type.id); setOpen(false); }
  }

  function handleLocationKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (locationOptions.length > 0) setHighlightedLocationIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : locationOptions.length - 1)) % locationOptions.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      chooseLocationOption(highlightedLocationIndex);
    } else if (event.key === 'Escape') setOpen(false);
  }

  function handleTypeKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (matchingTypes.length > 0) setHighlightedTypeIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : matchingTypes.length - 1)) % matchingTypes.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      chooseTypeOption(highlightedTypeIndex);
    } else if (event.key === 'Escape') setOpen(false);
  }

  return (
    <NodeViewWrapper as="span" className={`tag-wrap ${isEmpty ? 'tag-empty' : ''}`}>
      {(kind === 'tipo' || kind === 'ubicacion') && open ? (
        <span className="tag-chip tag-chip-editing" contentEditable={false}>
          <span className="tag-prefix" aria-label={kind} title={kind}>{tagIcon(kind)}</span>
          {kind === 'ubicacion' && district && <span className="tag-location-district">{district}</span>}
          <input ref={inputRef} value={query} placeholder={kind === 'tipo' ? 'escribe un tipo…' : district ? 'busca un área…' : 'busca un distrito…'} onChange={(event) => kind === 'tipo' ? changeCustomType(event.target.value) : setQuery(event.target.value)} onKeyDown={(event) => kind === 'ubicacion' ? handleLocationKeyDown(event) : handleTypeKeyDown(event)} onBlur={() => window.setTimeout(() => setOpen(false), 150)} />
        </span>
      ) : (
        <button type="button" className="tag-chip" contentEditable={false} onClick={() => setOpen((value) => !value)}>
          <span className="tag-prefix" aria-label={kind} title={kind}>{tagIcon(kind)}</span> {kind === 'tipo' ? (label || 'elige un tipo') : kind === 'tiempo' ? (iso ? new Date(iso).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' }) : 'elige fecha y hora') : (district ? `${district}${area ? ` · ${area}` : ''}` : 'elige un distrito')}
        </button>
      )}
      {open && (
        <span className="tag-popover" contentEditable={false}>
          {kind === 'tipo' ? (
            <span className="tag-suggestions">
              <small>{query ? 'Coincidencias' : 'Tipos sugeridos'}</small>
              {matchingTypes.map((type, index) => <button className={index === highlightedTypeIndex ? 'suggestion-highlighted' : ''} type="button" key={type.id} onMouseEnter={() => setHighlightedTypeIndex(index)} onMouseDown={(event) => { event.preventDefault(); chooseTypeOption(index); }}>{type.label}</button>)}
              {!matchingTypes.length && query && <em>Se guardará como tipo personalizado</em>}
            </span>
          ) : kind === 'ubicacion' ? (
            <span className="tag-suggestions">
              {!district ? <><small>Distritos</small>{locationOptions.map((option, index) => <button className={index === highlightedLocationIndex ? 'suggestion-highlighted' : ''} type="button" key={option.label} onMouseEnter={() => setHighlightedLocationIndex(index)} onMouseDown={(event) => { event.preventDefault(); chooseLocationOption(index); }}>{option.label}</button>)}</> : <><small>Áreas de {district}</small><button className={highlightedLocationIndex === 0 ? 'suggestion-highlighted' : ''} type="button" onMouseEnter={() => setHighlightedLocationIndex(0)} onMouseDown={(event) => { event.preventDefault(); chooseLocationOption(0); }}>Desconocido</button>{matchingAreas.map((item, index) => <button className={index + 1 === highlightedLocationIndex ? 'suggestion-highlighted' : ''} type="button" key={item} onMouseEnter={() => setHighlightedLocationIndex(index + 1)} onMouseDown={(event) => { event.preventDefault(); chooseLocationOption(index + 1); }}>{item}</button>)}</>}
              {district && !matchingAreas.length && query && <em>No encontramos esa área; puedes usar solo el distrito.</em>}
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
      kind: { default: 'tipo' }, id: { default: '' }, label: { default: '' }, iso: { default: '' }, district: { default: '' }, area: { default: '' },
    };
  },
  parseHTML() { return [{ tag: 'span[data-tag-kind]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', mergeAttributes(HTMLAttributes, { 'data-tag-kind': HTMLAttributes.kind }), `/${HTMLAttributes.kind}`]; },
  addNodeView() { return ReactNodeViewRenderer(TagView); },
});
