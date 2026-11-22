import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { getEditorExtensions, getTags } from '../editor/extensions';
import { slashItems } from '../editor/SlashCommand';
import { SlashMenu } from '../editor/SlashMenu';
import { detectAutoTagSuggestions, type AutoSuggestion } from '../editor/autoTagging';
import type { EntryTag } from '../types';

export type FollowUpData = { text: string; content: Record<string, unknown>; tags: EntryTag[]; nextFollowUpAt: string };
type Props = { onSave: (data: FollowUpData) => void };
type MenuState = { editor: Editor; range: { from: number; to: number }; query: string } | null;

export function FollowUpComposer({ onSave }: Props) {
  const [menu, setMenu] = useState<MenuState>(null);
  const [menuIndex, setMenuIndex] = useState(0);
  const [autoTagging, setAutoTagging] = useState(true);
  const [suggestions, setSuggestions] = useState<AutoSuggestion[]>([]);
  const [nextFollowUpAt, setNextFollowUpAt] = useState('');
  const editorRef = useRef<Editor | null>(null);
  const onMenuChange = useCallback((next: MenuState) => { setMenu(next); setMenuIndex(0); }, []);
  const editor = useEditor({ extensions: getEditorExtensions(onMenuChange, false), autofocus: false, editorProps: { attributes: { class: 'editor-content follow-up-editor', 'aria-label': 'Nuevo seguimiento' } }, onCreate: ({ editor: created }) => { editorRef.current = created; } });

  useEffect(() => {
    if (!editor) return;
    const update = () => setSuggestions(detectAutoTagSuggestions(editor.getText()));
    editor.on('update', update);
    update();
    return () => { editor.off('update', update); };
  }, [editor]);

  useEffect(() => {
    if (!menu) return;
    const items = slashItems.filter((item) => item.title.slice(1).startsWith(menu.query.toLowerCase()));
    if (!items.length) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setMenu(null); }
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setMenuIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length); }
      else if (event.key === 'Enter' || event.key === 'Tab') { event.preventDefault(); const item = items[menuIndex] ?? items[0]; menu.editor.chain().focus().deleteRange(menu.range).insertContent({ type: 'tag', attrs: item.kind === 'tipo' ? { kind: 'tipo' } : item.kind === 'tiempo' ? { kind: 'tiempo', iso: new Date().toISOString() } : { kind: 'ubicacion' } }).run(); setMenu(null); }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [menu, menuIndex]);

  function applySuggestion(suggestion: AutoSuggestion) {
    if (!editor) return;
    const range = findTextRange(editor, suggestion.match);
    const chain = editor.chain().focus();
    if (range) { chain.deleteRange(range); if ('replacementPrefix' in suggestion && suggestion.replacementPrefix) chain.insertContent(suggestion.replacementPrefix); }
    chain.insertContent({ type: 'tag', attrs: suggestion.attrs }).run();
  }

  function save() {
    if (!editor || editor.isEmpty) return;
    if (autoTagging) suggestions.forEach(applySuggestion);
    const tags = getTags(editor).map((tag) => ({ kind: tag.kind, value: tag.kind === 'tipo' ? { kind: 'tipo', id: tag.value.id, label: tag.value.label } : tag.kind === 'tiempo' ? { kind: 'tiempo', iso: tag.value.iso } : { kind: 'ubicacion', district: tag.value.district, area: tag.value.area || undefined }, position: tag.position })) as EntryTag[];
    onSave({ text: editor.getText(), content: editor.getJSON() as unknown as Record<string, unknown>, tags, nextFollowUpAt });
    editor.commands.clearContent();
    setNextFollowUpAt('');
  }

  return <div className="follow-up-composer"><div className="follow-up-composer-heading"><span><b>＋</b> Nuevo seguimiento</span><label className="auto-toggle"><input type="checkbox" checked={autoTagging} onChange={(event) => setAutoTagging(event.target.checked)} /><span className="toggle-track" /><span>Auto-aplicar</span></label></div><div className="follow-up-editor-frame"><EditorContent editor={editor} />{menu && <SlashMenu {...menu} selectedIndex={menuIndex} onSelect={setMenuIndex} onClose={() => setMenu(null)} />}<p className="hint">Puedes usar <kbd>/tipo</kbd>, <kbd>/tiempo</kbd> o <kbd>/ubicacion</kbd>.</p></div>{suggestions.length > 0 && <div className="follow-up-suggestions">{suggestions.map((suggestion) => <span key={suggestion.key}>✦ {suggestion.title}</span>)}</div>}<div className="follow-up-composer-actions"><label>Próximo seguimiento<input type="datetime-local" value={nextFollowUpAt} onChange={(event) => setNextFollowUpAt(event.target.value)} /></label><button className="save-button" type="button" onClick={save}>Guardar seguimiento</button></div></div>;
}

function findTextRange(editor: Editor, target: string): { from: number; to: number } | null {
  const wanted = target.toLocaleLowerCase();
  let result: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, position) => { if (result || !node.isText || !node.text) return; const index = node.text.toLocaleLowerCase().indexOf(wanted); if (index >= 0) result = { from: position + index, to: position + index + target.length }; });
  return result;
}
