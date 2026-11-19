import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';
import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/core';

export const slashItems = [
  { title: '/tipo', description: 'Seleccionar tipo de incidente', kind: 'tipo' as const },
  { title: '/tiempo', description: 'Registrar fecha y hora', kind: 'tiempo' as const },
  { title: '/ubicacion', description: 'Seleccionar distrito y área', kind: 'ubicacion' as const },
];

export function createSlashExtension(onMenuChange: (props: { editor: Editor; range: { from: number; to: number }; query: string } | null) => void) {
  const options: Omit<SuggestionOptions, 'editor'> = {
    char: '/',
    startOfLine: false,
    items: ({ query }) => slashItems.filter((item) => item.title.slice(1).startsWith(query.toLowerCase())),
    command: ({ editor, range, props }) => {
      const item = props as (typeof slashItems)[number];
      editor.chain().focus().deleteRange(range).insertContent({ type: 'tag', attrs: item.kind === 'tipo' ? { kind: 'tipo' } : item.kind === 'tiempo' ? { kind: 'tiempo', iso: new Date().toISOString() } : { kind: 'ubicacion' } }).run();
    },
    render: () => ({
      onStart: (props) => onMenuChange({ editor: props.editor, range: props.range, query: props.query }),
      onUpdate: (props) => onMenuChange({ editor: props.editor, range: props.range, query: props.query }),
      onExit: () => onMenuChange(null),
    }),
  };
  return Extension.create({ name: 'slash-command', addProseMirrorPlugins() { return [Suggestion({ ...options, editor: this.editor })]; } });
}
