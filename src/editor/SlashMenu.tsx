import type { Editor } from '@tiptap/core';
import { slashItems } from './SlashCommand';

type Props = { editor: Editor; range: { from: number; to: number }; query: string; onClose: () => void; selectedIndex: number; onSelect: (index: number) => void };

export function SlashMenu({ editor, range, query, onClose, selectedIndex, onSelect }: Props) {
  const items = slashItems.filter((item) => item.title.slice(1).startsWith(query.toLowerCase()));
  if (!items.length) return null;
  return <div className="slash-menu">
    {items.map((item, index) => <button className={index === selectedIndex ? 'selected' : ''} key={item.title} type="button" onMouseEnter={() => onSelect(index)} onMouseDown={(event) => { event.preventDefault(); editor.chain().focus().deleteRange(range).insertContent({ type: 'tag', attrs: item.kind === 'tipo' ? { kind: 'tipo' } : item.kind === 'tiempo' ? { kind: 'tiempo', iso: new Date().toISOString() } : { kind: 'ubicacion' } }).run(); onClose(); }}><strong>{item.title}</strong><span>{item.description}</span></button>)}
  </div>;
}
