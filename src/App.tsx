import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { getEditorExtensions, getTags } from './editor/extensions';
import { slashItems } from './editor/SlashCommand';
import { detectAutoTagSuggestions, type AutoSuggestion } from './editor/autoTagging';
import { getAutomaticCorrection, getLocationCorrection, getWordAtCursor, getWordSuggestions } from './editor/spellCheck';
import { SlashMenu } from './editor/SlashMenu';
import { EntryList } from './components/EntryList';
import { StructuredIncidentForm } from './components/StructuredIncidentForm';
import type { FollowUpData } from './components/FollowUpComposer';
import { loadEntries, saveEntries } from './storage/entries';
import type { Entry, Status } from './types';
import './styles.css';

type MenuState = { editor: Editor; range: { from: number; to: number }; query: string } | null;

export default function App() {
	const [entries, setEntries] = useState<Entry[]>(() => loadEntries());
	const todayLabel = new Intl.DateTimeFormat('es-CR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
	const operator = 'Centro de monitoreo';
	const [menu, setMenu] = useState<MenuState>(null);
	const [menuIndex, setMenuIndex] = useState(0);
	const [notice, setNotice] = useState('');
	const [page, setPage] = useState<'dashboard' | 'structured'>('dashboard');
  const [autoTagging, setAutoTagging] = useState(true);
  const [autoSuggestions, setAutoSuggestions] = useState<AutoSuggestion[]>([]);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
	const [appliedSuggestions, setAppliedSuggestions] = useState<Set<string>>(new Set());
	const [spellSuggestion, setSpellSuggestion] = useState<{ word: string; from: number; to: number; suggestions: string[] } | null>(null);
	const [dismissedSpellWords, setDismissedSpellWords] = useState<Set<string>>(new Set());
	const [spellCorrectionEnabled, setSpellCorrectionEnabled] = useState(true);
	const [correctionNotice, setCorrectionNotice] = useState<{ original: string; corrected: string } | null>(null);
	const [isDesktop] = useState(detectDesktop);
	const editorRef = useRef<Editor | null>(null);
	const lastCorrection = useRef<{ from: number; corrected: string; original: string } | null>(null);
	const correctionNoticeTimer = useRef<number | null>(null);
	const appliedSuggestionKeys = useRef(new Set<string>());
	const autoTaggingRef = useRef(autoTagging);
	const spellCorrectionRef = useRef(spellCorrectionEnabled);
	const onMenuChange = useCallback((next: MenuState) => { setMenu(next); setMenuIndex(0); }, []);
	const editor = useEditor({ extensions: getEditorExtensions(onMenuChange, false), autofocus: true, editorProps: { attributes: { class: 'editor-content', 'aria-label': 'Nueva entrada', spellcheck: 'true' }, handleKeyDown: (_view, event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); saveEntry(); return true; } if (event.key === 'Backspace' && lastCorrection.current && editorRef.current) { const current = editorRef.current; const { from, to } = current.state.selection; const correction = lastCorrection.current; const end = correction.from + correction.corrected.length + 1; if (from === to && from === end) { event.preventDefault(); current.chain().focus().deleteRange({ from: correction.from, to: end }).insertContent(`${correction.original} `).run(); lastCorrection.current = null; setCorrectionNotice(null); return true; } lastCorrection.current = null; } if (isDesktop && spellCorrectionRef.current && event.key === ' ' && editorRef.current) correctWordAtCursor(editorRef.current, lastCorrection, setCorrectionNotice, correctionNoticeTimer); return false; } }, onCreate: ({ editor: created }) => { editorRef.current = created; } });

	useEffect(() => { saveEntries(entries); }, [entries]);
	useEffect(() => { autoTaggingRef.current = autoTagging; }, [autoTagging]);
	useEffect(() => { spellCorrectionRef.current = spellCorrectionEnabled; }, [spellCorrectionEnabled]);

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
				pending.forEach((suggestion) => applyAutoSuggestion(suggestion));
			}
		}
		const tags = getTags(editor);
		const tipo = tags.find((tag) => tag.kind === 'tipo');
		const tiempo = tags.find((tag) => tag.kind === 'tiempo');
		if (!tipo || !tipo.value.id) { setNotice('Falta completar el tag /tipo.'); return; }
		if (!tiempo || !tiempo.value.iso) { setNotice('Falta completar el tag /tiempo.'); return; }
		const text = plainText(editor);
		const id = crypto.randomUUID();
		const next: Entry = { id, caseId: id, kind: 'incidente', type: 'reporte', text, content: editor.getJSON() as unknown as Record<string, unknown>, tags: tags.map((tag) => ({ kind: tag.kind, value: tag.kind === 'tipo' ? { kind: 'tipo', id: tag.value.id, label: tag.value.label } : tag.kind === 'tiempo' ? { kind: 'tiempo', iso: tag.value.iso } : { kind: 'ubicacion', district: tag.value.district, area: tag.value.area || undefined }, position: tag.position })), occurredAt: tiempo.value.iso, loggedAt: new Date().toISOString(), operator, status: 'abierto' };
		setEntries((current) => [next, ...current]);
		editor.commands.clearContent();
		setNotice('Entrada guardada.');
		editor.commands.focus();
	}

	function cycleStatus(caseId: string) { setEntries((current) => current.map((entry) => (entry.caseId ?? entry.id) === caseId ? { ...entry, status: nextStatus(entry.status) } : entry)); }

	function saveFollowUp(caseId: string, data: FollowUpData) {
		const root = entries.find((entry) => (entry.caseId ?? entry.id) === caseId && (entry.kind ?? 'incidente') === 'incidente');
		const followUp: Entry = { id: crypto.randomUUID(), caseId, parentId: root?.id, kind: 'seguimiento', type: 'nota', text: data.text, content: data.content, tags: data.tags, occurredAt: null, loggedAt: new Date().toISOString(), operator, status: root?.status ?? 'en_proceso' };
		setEntries((current) => [followUp, ...current]);
		setNotice('Seguimiento guardado.');
	}

	function clearEntries() {
		setEntries([]);
	}

  function applyAutoSuggestion(suggestion: AutoSuggestion) {
    if (!editor) return;
    appliedSuggestionKeys.current.add(suggestion.key);
    const range = findTextRange(editor, suggestion.match);
    if (range) {
      const chain = editor.chain().focus().deleteRange(range);
      if ('replacementPrefix' in suggestion && suggestion.replacementPrefix) chain.insertContent(suggestion.replacementPrefix);
      chain.insertContent({ type: 'tag', attrs: suggestion.attrs }).run();
    }
    else editor.chain().focus().insertContent({ type: 'tag', attrs: suggestion.attrs }).run();
    setAppliedSuggestions((current) => new Set(current).add(suggestion.key));
  }

  function applyAllAutoSuggestions() {
    autoSuggestions.forEach((suggestion) => {
      if (!appliedSuggestionKeys.current.has(suggestion.key)) applyAutoSuggestion(suggestion);
    });
  }

	return <main className="app-shell">
		<aside className="side-rail">
			<div className="logo-lockup"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="Montes de Oca Gobierno Local" /><span>Centro de monitoreo</span></div>
			<nav className="main-nav"><button className={page === 'dashboard' ? 'active' : ''} onClick={() => setPage('dashboard')}><span className="nav-icon">＋</span>Nueva entrada</button><button className={page === 'dashboard' ? '' : 'active'} onClick={() => setPage('structured')}><span className="nav-icon">▣</span>Formulario operativo</button><button className={page === 'dashboard' ? '' : ''} onClick={() => { setPage('dashboard'); window.setTimeout(() => document.getElementById('entradas')?.scrollIntoView({ behavior: 'smooth' }), 0); }}><span className="nav-icon">▤</span>Bitácora</button></nav>
			<div className="rail-footer"><span className="live-dot" />Sistema operativo<div className="rail-version">BITÁCORA · v0.1</div></div>
		</aside>
		<div className="main-column">
		{page === 'structured' ? <><header className="topbar"><div><p className="eyebrow">Miércoles · 19 de noviembre, 2026</p><h1>Formulario operativo</h1></div><span className="live-pill"><span className="live-dot" />En vivo</span></header><div className="dashboard-intro"><div className="intro-meta"><span>Entrada alternativa</span><b>Estructurada</b></div></div><StructuredIncidentForm /></> : <>
			<header className="topbar"><div><p className="eyebrow">{todayLabel}</p><h1>Panel de incidencias</h1></div><span className="live-pill"><span className="live-dot" />En vivo</span></header>
			<div className="dashboard-intro"><div className="intro-meta"><span>Entradas hoy</span><b>{entries.length}</b></div></div>
      <div className="workspace"><section className="composer-panel" id="nueva"><div className="section-heading"><div><p className="eyebrow">01 / Registrar</p><h2>Nueva incidencia</h2></div><div className="composer-tools">{isDesktop && <label className="auto-toggle"><input type="checkbox" checked={spellCorrectionEnabled} onChange={(event) => setSpellCorrectionEnabled(event.target.checked)} /><span className="toggle-track" /><span>Corrección ortográfica</span></label>}<span className="shortcut">Ctrl + Enter <span>guardar</span></span></div></div><div className="editor-frame"><div className="editor-label"><span className="signal-icon">✦</span> Escribe el reporte</div><EditorContent editor={editor} />{menu && <SlashMenu {...menu} selectedIndex={menuIndex} onSelect={setMenuIndex} onClose={() => setMenu(null)} />}<p className="hint">Usa <kbd>/tipo</kbd> y <kbd>/tiempo</kbd> para agregar datos al reporte.</p></div>{spellSuggestion && <div className="spell-suggestion-bar"><div><strong>Revisar “{spellSuggestion.word}”</strong><small>Selecciona una sugerencia para reemplazarla</small></div><div className="spell-suggestion-actions">{spellSuggestion.suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => { editor?.chain().focus().deleteRange({ from: spellSuggestion.from, to: spellSuggestion.to }).insertContent(suggestion).run(); setSpellSuggestion(null); }}>{suggestion}</button>)}<button type="button" className="spell-dismiss" onClick={() => { setDismissedSpellWords((current) => new Set(current).add(spellSuggestion.word.toLowerCase())); setSpellSuggestion(null); }}>Descartar</button></div></div>}{autoSuggestions.length > 0 && <div className="auto-suggestions"><div className="suggestion-heading"><span><span className="spark">✦</span> Sugerencias detectadas</span><div><label className="auto-toggle"><input type="checkbox" checked={autoTagging} onChange={(event) => setAutoTagging(event.target.checked)} /><span className="toggle-track" /><span>Auto-aplicar al guardar</span></label>{autoSuggestions.length >= 2 && <button className="apply-all" type="button" onClick={applyAllAutoSuggestions}>Aplicar todas</button>}</div></div>{autoSuggestions.map((suggestion) => { const isApplied = appliedSuggestions.has(suggestion.key) || (editor ? getTags(editor).some((tag) => tag.kind === suggestion.kind) : false); return <div className="auto-suggestion" key={suggestion.key}><div><strong>{suggestion.title}</strong><small>{isApplied ? 'Aplicado' : suggestion.detail}</small></div><div className="suggestion-actions"><button type="button" disabled={isApplied} onClick={() => applyAutoSuggestion(suggestion)}>{isApplied ? 'Aplicado' : 'Aplicar'}</button><button type="button" className="dismiss-suggestion" aria-label="Descartar sugerencia" onClick={() => setDismissedSuggestions((current) => new Set(current).add(suggestion.key))}>×</button></div></div>; })}</div>}{notice && <p className={`notice ${notice.includes('guardada') ? 'success' : ''}`}>{notice}</p>}<button className="save-button" onClick={saveEntry}>Registrar incidencia <span>⌘↵</span></button></section><div id="entradas"><EntryList entries={entries} onStatusChange={cycleStatus} onSaveFollowUp={saveFollowUp} onClearEntries={clearEntries} /></div></div>
		</>}
		</div>
		{correctionNotice && <div className="correction-toast"><span><strong>Corrección aplicada</strong><small>{correctionNotice.original} → {correctionNotice.corrected}</small></span><button type="button" onClick={() => { if (editor && lastCorrection.current) { const correction = lastCorrection.current; editor.chain().focus().deleteRange({ from: correction.from, to: correction.from + correction.corrected.length }).insertContent(correction.original).run(); lastCorrection.current = null; } setCorrectionNotice(null); }}>Revertir</button></div>}
	</main>;
}

function nextStatus(status: Status): Status { return status === 'abierto' ? 'en_proceso' : status === 'en_proceso' ? 'cerrado' : 'abierto'; }

function detectDesktop(): boolean {
	if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
	return !window.matchMedia('(pointer: coarse)').matches && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function correctWordAtCursor(editor: Editor, lastCorrection: { current: { from: number; corrected: string; original: string } | null }, setNotice: (notice: { original: string; corrected: string } | null) => void, noticeTimer: { current: number | null }): void {
	const word = getWordAtCursor(editor);
	if (!word) return;
	const beforeWord = editor.state.doc.textBetween(Math.max(0, word.from - 80), word.from, ' ');
	const locationCorrection = getLocationCorrection(beforeWord, word);
	const beforeWordTrimmed = beforeWord.trimEnd();
	const correction = locationCorrection?.corrected ?? getAutomaticCorrection(word.word) ?? (word.word.length > 1 && (beforeWordTrimmed.length === 0 || /[.!?]$/.test(beforeWordTrimmed)) ? capitalize(word.word) : null);
	if (!correction || correction === word.word) return;
	const from = locationCorrection?.from ?? word.from;
	const original = locationCorrection?.original ?? word.word;
	editor.chain().focus().deleteRange({ from, to: word.to }).insertContent(correction).run();
	lastCorrection.current = { from, corrected: correction, original };
	setNotice({ original, corrected: correction });
	if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
	noticeTimer.current = window.setTimeout(() => setNotice(null), 4000);
}

function capitalize(word: string): string { return word.charAt(0).toUpperCase() + word.slice(1); }

function findTextRange(editor: Editor, target: string): { from: number; to: number } | null {
	const wanted = target.toLocaleLowerCase();
	let result: { from: number; to: number } | null = null;
	editor.state.doc.descendants((node, position) => {
		if (result || !node.isText || !node.text) return;
		const index = node.text.toLocaleLowerCase().indexOf(wanted);
		if (index >= 0) result = { from: position + index, to: position + index + target.length };
	});
	return result;
}

function plainText(editor: Editor): string {
	const parts: string[] = [];
	editor.state.doc.descendants((node) => { if (node.type.name === 'text') parts.push(node.text ?? ''); else if (node.type.name === 'tag') parts.push(node.attrs.kind === 'tipo' ? `[${node.attrs.label || 'tipo pendiente'}]` : node.attrs.kind === 'tiempo' ? `[${node.attrs.iso ? new Date(node.attrs.iso).toLocaleString('es-CR') : 'tiempo pendiente'}]` : `[${node.attrs.district || 'ubicación pendiente'}${node.attrs.area ? ` · ${node.attrs.area}` : ''}]`); });
	return parts.join(' ').replace(/\s+/g, ' ').trim();
}
