import type { Entry, Status } from '../types';
import { entryTypeLabels } from '../config/entryTypes';
import { incidentTypes } from '../config/incidentTypes';

type Props = { entries: Entry[]; onStatusChange: (id: string) => void };
type Filters = { search: string; type: string; status: string };

export function EntryList({ entries, onStatusChange }: Props) {
  const [filters, setFilters] = useState<Filters>({ search: '', type: '', status: '' });
  const filtered = entries.filter((entry) => {
    const typeTag = entry.tags.find((tag) => tag.kind === 'tipo');
    return entry.text.toLowerCase().includes(filters.search.toLowerCase()) && (!filters.type || typeTag?.value.kind === 'tipo' && typeTag.value.id === filters.type) && (!filters.status || entry.status === filters.status);
  });
  return <section className="entries-panel"><div className="section-heading"><div><p className="eyebrow">Actividad reciente</p><h2>Entradas</h2></div><span className="count">{filtered.length}</span></div>
    <div className="filters"><input placeholder="Buscar en la bitácora…" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}><option value="">Todos los tipos</option>{incidentTypes.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}</select><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">Todos los estados</option><option value="abierto">Abierto</option><option value="en_proceso">En proceso</option><option value="cerrado">Cerrado</option></select></div>
    <div className="entry-table"><div className="entry-row table-head"><span>Registro</span><span>Detalle</span><span>Estado</span></div>{filtered.map((entry) => <div className="entry-row" key={entry.id}><div><strong>{new Date(entry.loggedAt).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' })}</strong><small>{entry.operator} · {entryTypeLabels[entry.type]}</small></div><div><p>{entry.text}</p><small>{typeLabel(entry)}</small></div><button className={`status status-${entry.status}`} onClick={() => onStatusChange(entry.id)}>{statusLabel(entry.status)}</button></div>)}</div>
  </section>;
}

function statusLabel(status: Status) { return { abierto: 'Abierto', en_proceso: 'En proceso', cerrado: 'Cerrado' }[status]; }
function typeLabel(entry: Entry) { const tag = entry.tags.find((item) => item.kind === 'tipo'); return tag?.value.kind === 'tipo' ? tag.value.label : 'Sin tipo'; }
import { useState } from 'react';
