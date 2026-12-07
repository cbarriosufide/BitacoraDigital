import { useState } from 'react';
import type { Entry } from '../types';
import type { FollowUpData } from './FollowUpComposer';
import { entryTypeLabels } from '../config/entryTypes';
import { incidentTypes } from '../config/incidentTypes';
import { EntryContent } from './EntryContent';
import { CaseTimeline } from './CaseTimeline';

type Props = { entries: Entry[]; onStatusChange: (caseId: string) => void; onSaveFollowUp: (caseId: string, data: FollowUpData) => void; onClearEntries: () => void };
type Filters = { search: string; type: string; status: string };

export function EntryList({ entries, onStatusChange, onSaveFollowUp, onClearEntries }: Props) {
  const [filters, setFilters] = useState<Filters>({ search: '', type: '', status: '' });
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);
  const filtered = entries.filter((entry) => {
    const typeTag = entry.tags.find((tag) => tag.kind === 'tipo');
    return entry.text.toLowerCase().includes(filters.search.toLowerCase()) && (!filters.type || typeTag?.value.kind === 'tipo' && typeTag.value.id === filters.type) && (!filters.status || entry.status === filters.status);
  });

  function clearEntries() {
    if (entries.length === 0 || window.confirm('¿Borrar todas las entradas guardadas localmente? Esta acción no se puede deshacer.')) onClearEntries();
  }

  return <section className="entries-panel"><div className="section-heading"><div><p className="eyebrow">02 / Seguimiento</p><h2>Entradas</h2></div><span className="count">{filtered.length}</span></div>
    <div className="filters"><input placeholder="Buscar en la bitácora…" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}><option value="">Todos los tipos</option>{incidentTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}</select><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">Todos los estados</option><option value="abierto">Abierto</option><option value="en_proceso">En proceso</option><option value="cerrado">Cerrado</option></select></div>
    <div className="entry-table"><div className="entry-row table-head"><span>Fecha de registro</span><span>Entrada</span><span>Estado</span></div>{filtered.map((entry) => { const caseId = entry.caseId ?? entry.id; const expanded = expandedCaseId === caseId; return <div className="entry-group" key={entry.id}><button className={`entry-row entry-row-button ${expanded ? 'entry-row-expanded' : ''}`} type="button" onClick={() => setExpandedCaseId(expanded ? null : caseId)}><span className="entry-date"><strong>{new Date(entry.loggedAt).toLocaleDateString('es-CR', { dateStyle: 'medium' })}</strong><small>{new Date(entry.loggedAt).toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' })}</small></span><span className="entry-summary"><p><EntryContent entry={entry} /></p><small>{entry.kind === 'seguimiento' ? 'Seguimiento' : entryTypeLabels[entry.type]} · {typeLabel(entry)}</small></span><span className={`entry-state status-${entry.status}`}>{statusLabel(entry.status)} <span className="entry-chevron">{expanded ? '⌃' : '⌄'}</span></span></button>{expanded && <CaseTimeline caseId={caseId} entries={entries} onClose={() => setExpandedCaseId(null)} onSave={(data) => onSaveFollowUp(caseId, data)} />}</div>; })}</div>
    <div className="clear-entries-wrap"><button className="clear-entries-button" type="button" onClick={clearEntries}>⌫ Borrar entradas locales</button></div>
  </section>;
}

function statusLabel(status: Entry['status']) { return { abierto: 'Abierto', en_proceso: 'En proceso', cerrado: 'Cerrado' }[status]; }
function typeLabel(entry: Entry) { const tag = entry.tags.find((item) => item.kind === 'tipo'); return tag?.value.kind === 'tipo' ? tag.value.label : 'Sin tipo'; }
