import StarterKit from '@tiptap/starter-kit';
import { TagNode } from './TagNode';
import { createSlashExtension } from './SlashCommand';
import { SpellCheckExtension } from './SpellCheckExtension';
import type { Editor } from '@tiptap/core';

export function getEditorExtensions(onMenuChange: Parameters<typeof createSlashExtension>[0], spellCheckEnabled = true) {
  return [StarterKit, TagNode, ...(spellCheckEnabled ? [SpellCheckExtension] : []), createSlashExtension(onMenuChange)];
}

export function getTags(editor: Editor) {
  const tags: { kind: 'tipo' | 'tiempo' | 'ubicacion'; value: Record<string, string>; position: number }[] = [];
  editor.state.doc.descendants((node, position) => {
    if (node.type.name === 'tag') tags.push({ kind: node.attrs.kind, value: { ...node.attrs }, position });
  });
  return tags;
}
