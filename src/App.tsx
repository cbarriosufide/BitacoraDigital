import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { getEditorExtensions, getTags } from './editor/extensions';
import { slashItems } from './editor/SlashCommand';
import { detectAutoTagSuggestions, type AutoSuggestion } from './editor/autoTagging';
import { SlashMenu } from './editor/SlashMenu';
import { EntryList } from './components/EntryList';
import { loadEntries, operators, saveEntries } from './storage/entries';
import type { Entry, Status } from './types';
import './styles.css';

type MenuState = { editor: Editor; range: { from: number; to: number }; query: string } | null;

export default function App() {
	const [entries, setEntries] = useState<Entry[]>(() => loadEntries());
	const [operator, setOperator] = useState(operators[0]);
	const [menu, setMenu] = useState<MenuState>(null);
	const [menuIndex, setMenuIndex] = useState(0);
	const [notice, setNotice] = useState('');
  const [autoTagging, setAutoTagging] = useState(true);
  const [autoSuggestions, setAutoSuggestions] = useState<AutoSuggestion[]>([]);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
	const [appliedSuggestions, setAppliedSuggestions] = useState<Set<string>>(new Set());
	const editorRef = useRef<Editor | null>(null);
	const appliedSuggestionKeys = useRef(new Set<string>());
	const autoTaggingRef = useRef(autoTagging);
	const onMenuChange = useCallback((next: MenuState) => { setMenu(next); setMenuIndex(0); }, []);
	const editor = useEditor({ extensions: getEditorExtensions(onMenuChange), autofocus: true, editorProps: { attributes: { class: 'editor-content', 'aria-label': 'Nueva entrada' }, handleKeyDown: (_view, event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); saveEntry(); return true; } return false; } }, onCreate: ({ editor: created }) => { editorRef.current = created; } });

	useEffect(() => { saveEntries(entries); }, [entries]);
	useEffect(() => { autoTaggingRef.current = autoTagging; }, [autoTagging]);

  useEffect(() => {
    if (!editor) return;
    const updateSuggestions = () => {
      const detected = detectAutoTagSuggestions(editor.getText());
      const detectedKeys = new Set(detected.map((suggestion) => suggestion.key));
      appliedSuggestionKeys.current.forEach((key) => { if (!detectedKeys.has(key)) appliedSuggestionKeys.current.delete(key); });
      setAutoSuggestions(detected.filter((suggestion) => !dismissedSuggestions.has(suggestion.key)));
    };
    editor.on('update', updateSuggestions);
    updateSuggestions();
    return () => { editor.off('update', updateSuggestions); };
  }, [editor, autoTagging, dismissedSuggestions]);

	// Keep slash-command navigation keyboard-first while the menu is visible.
	useEffect(() => {
		if (!menu) return;
		const items = slashItems.filter((item) => item.title.slice(1).startsWith(menu.query.toLowerCase()));
		if (!items.length) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') { event.preventDefault(); setMenu(null); return; }
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setMenuIndex((index) => (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length); return; }
			if (event.key === 'Enter' || event.key === 'Tab') {
				event.preventDefault();
				const kind = items[menuIndex]?.kind ?? 'tipo';
				menu.editor.chain().focus().deleteRange(menu.range).insertContent({ type: 'tag', attrs: kind === 'tipo' ? { kind } : kind === 'tiempo' ? { kind, iso: new Date().toISOString() } : { kind: 'ubicacion' } }).run();
				setMenu(null);
			}
		};
		window.addEventListener('keydown', onKeyDown, true);
		return () => window.removeEventListener('keydown', onKeyDown, true);
	}, [menu, menuIndex]);

	function saveEntry() {
		if (!editor || editor.isEmpty) { setNotice('Escribe una entrada antes de guardar.'); return; }
		if (autoTaggingRef.current) {
			const existingKinds = new Set(getTags(editor).map((tag) => tag.kind));
			const pending = detectAutoTagSuggestions(editor.getText()).filter((suggestion) => !existingKinds.has(suggestion.kind));
			if (pending.length > 0) {
				pending.forEach((suggestion) => appliedSuggestionKeys.current.add(suggestion.key));
				const chain = editor.chain().focus();
				pending.forEach((suggestion) => chain.insertContent({ type: 'tag', attrs: suggestion.attrs }));
				chain.run();
				setAppliedSuggestions((current) => new Set([...current, ...pending.map((suggestion) => suggestion.key)]));
			}
		}
		const tags = getTags(editor);
		const tipo = tags.find((tag) => tag.kind === 'tipo');
		const tiempo = tags.find((tag) => tag.kind === 'tiempo');
		if (!tipo || !tipo.value.id) { setNotice('Falta completar el tag /tipo.'); return; }
		if (!tiempo || !tiempo.value.iso) { setNotice('Falta completar el tag /tiempo.'); return; }
		const text = plainText(editor);
		const next: Entry = { id: crypto.randomUUID(), type: 'reporte', text, content: editor.getJSON() as unknown as Record<string, unknown>, tags: tags.map((tag) => ({ kind: tag.kind, value: tag.kind === 'tipo' ? { kind: 'tipo', id: tag.value.id, label: tag.value.label } : tag.kind === 'tiempo' ? { kind: 'tiempo', iso: tag.value.iso } : { kind: 'ubicacion', district: tag.value.district, area: tag.value.area || undefined }, position: tag.position })), occurredAt: tiempo.value.iso, loggedAt: new Date().toISOString(), operator, status: 'abierto' };
		setEntries((current) => [next, ...current]);
		editor.commands.clearContent();
		setNotice('Entrada guardada.');
		editor.commands.focus();
	}

	function cycleStatus(id: string) { setEntries((current) => current.map((entry) => entry.id === id ? { ...entry, status: nextStatus(entry.status) } : entry)); }

  function applyAutoSuggestion(suggestion: AutoSuggestion) {
    if (!editor) return;
    appliedSuggestionKeys.current.add(suggestion.key);
    editor.chain().focus().insertContent({ type: 'tag', attrs: suggestion.attrs }).run();
    setAppliedSuggestions((current) => new Set(current).add(suggestion.key));
  }

  function applyAllAutoSuggestions() {
    autoSuggestions.forEach((suggestion) => {
      if (!appliedSuggestionKeys.current.has(suggestion.key)) applyAutoSuggestion(suggestion);
    });
  }

	return <main className="app-shell">
		<aside className="side-rail">
			<div className="logo-lockup"><img src="/logo.png" alt="Montes de Oca Gobierno Local" /><span>Centro de monitoreo</span></div>
			<nav className="main-nav"><a className="active" href="#nueva"><span className="nav-icon">＋</span>Nueva entrada</a><a href="#entradas"><span className="nav-icon">▤</span>Bitácora</a></nav>
			<div className="rail-footer"><span className="live-dot" />Sistema operativo<div className="rail-version">BITÁCORA · v0.1</div></div>
		</aside>
		<div className="main-column">
			<header className="topbar"><div><p className="eyebrow">Miércoles · 19 de noviembre, 2026</p><h1>Panel de incidencias</h1></div><div className="topbar-actions"><label className="operator-select"><span>Operador</span><select value={operator} onChange={(event) => setOperator(event.target.value)}>{operators.map((name) => <option key={name}>{name}</option>)}</select></label><div className="avatar">{operator.slice(-2)}</div></div></header>
			<div className="dashboard-intro"><div className="intro-meta"><span>Entradas hoy</span><b>{entries.length}</b></div></div>
      <div className="workspace"><section className="composer-panel" id="nueva"><div className="section-heading"><div><p className="eyebrow">01 / Registrar</p><h2>Nueva incidencia</h2></div><div className="composer-tools"><span className="shortcut">Ctrl + Enter <span>guardar</span></span></div></div><div className="editor-frame"><div className="editor-label"><span className="signal-icon">✦</span> Escribe el reporte</div><EditorContent editor={editor} />{menu && <SlashMenu {...menu} selectedIndex={menuIndex} onSelect={setMenuIndex} onClose={() => setMenu(null)} />}<p className="hint">Usa <kbd>/tipo</kbd> y <kbd>/tiempo</kbd> para agregar datos al reporte.</p></div>{autoSuggestions.length > 0 && <div className="auto-suggestions"><div className="suggestion-heading"><span><span className="spark">✦</span> Sugerencias detectadas</span><div><label className="auto-toggle"><input type="checkbox" checked={autoTagging} onChange={(event) => setAutoTagging(event.target.checked)} /><span className="toggle-track" /><span>Auto-aplicar al guardar</span></label>{autoSuggestions.length >= 2 && <button className="apply-all" type="button" onClick={applyAllAutoSuggestions}>Aplicar todas</button>}</div></div>{autoSuggestions.map((suggestion) => { const isApplied = appliedSuggestions.has(suggestion.key) || (editor ? getTags(editor).some((tag) => tag.kind === suggestion.kind) : false); return <div className="auto-suggestion" key={suggestion.key}><div><strong>{suggestion.title}</strong><small>{isApplied ? 'Aplicado' : suggestion.detail}</small></div><div className="suggestion-actions"><button type="button" disabled={isApplied} onClick={() => applyAutoSuggestion(suggestion)}>{isApplied ? 'Aplicado' : 'Aplicar'}</button><button type="button" className="dismiss-suggestion" aria-label="Descartar sugerencia" onClick={() => setDismissedSuggestions((current) => new Set(current).add(suggestion.key))}>×</button></div></div>; })}</div>}{notice && <p className={`notice ${notice.includes('guardada') ? 'success' : ''}`}>{notice}</p>}<button className="save-button" onClick={saveEntry}>Registrar incidencia <span>⌘↵</span></button></section><div id="entradas"><EntryList entries={entries} onStatusChange={cycleStatus} /></div></div>
		</div>
	</main>;
}

function nextStatus(status: Status): Status { return status === 'abierto' ? 'en_proceso' : status === 'en_proceso' ? 'cerrado' : 'abierto'; }

function plainText(editor: Editor): string {
	const parts: string[] = [];
	editor.state.doc.descendants((node) => { if (node.type.name === 'text') parts.push(node.text ?? ''); else if (node.type.name === 'tag') parts.push(node.attrs.kind === 'tipo' ? `[${node.attrs.label || 'tipo pendiente'}]` : node.attrs.kind === 'tiempo' ? `[${node.attrs.iso ? new Date(node.attrs.iso).toLocaleString('es-CR') : 'tiempo pendiente'}]` : `[${node.attrs.district || 'ubicación pendiente'}${node.attrs.area ? ` · ${node.attrs.area}` : ''}]`); });
	return parts.join(' ').replace(/\s+/g, ' ').trim();
}
