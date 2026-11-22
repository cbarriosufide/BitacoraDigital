import type { Entry } from '../types';
import { FollowUpComposer, type FollowUpData } from './FollowUpComposer';
import { EntryContent } from './EntryContent';

type Props = { caseId: string; entries: Entry[]; onClose: () => void; onSave: (data: FollowUpData) => void };

export function CaseTimeline({ caseId, entries, onClose, onSave }: Props) {
  const timeline = entries.filter((entry) => (entry.caseId ?? entry.id) === caseId).sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
  const incident = timeline.find((entry) => (entry.kind ?? 'incidente') === 'incidente') ?? timeline[0];

  return <section className="case-panel" id="selected-case">
    <div className="case-heading"><div><p className="eyebrow">Caso · {caseId.slice(0, 8)}</p><h2>Seguimiento de incidencia</h2></div><button className="case-close" type="button" onClick={onClose}>Cerrar ×</button></div>
    {incident && <div className="case-details"><span><b>Tipo</b>{tagValue(incident, 'tipo')}</span><span><b>Ubicación</b>{tagValue(incident, 'ubicacion')}</span><span><b>Ocurrió</b>{tagValue(incident, 'tiempo')}</span><span><b>Estado</b><strong className={`status status-${incident.status}`}>{statusLabel(incident.status)}</strong></span></div>}
    <div className="case-timeline">{timeline.map((entry) => <article className={`timeline-entry timeline-${entry.kind ?? 'incidente'}`} key={entry.id}><div className="timeline-marker" /><div><small>{(entry.kind ?? 'incidente') === 'incidente' ? 'Incidente inicial' : 'Seguimiento'} · {new Date(entry.loggedAt).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' })}</small><p><EntryContent entry={entry} /></p>{entry.nextFollowUpAt && <em className="next-follow-up">Próximo seguimiento: {new Date(entry.nextFollowUpAt).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' })}</em>}</div></article>)}</div>
    {incident && <FollowUpComposer onSave={onSave} />}
  </section>;
}

function tagValue(entry: Entry, kind: 'tipo' | 'ubicacion' | 'tiempo'): string {
  const tag = entry.tags.find((item) => item.kind === kind);
  if (!tag) return '—';
  if (tag.value.kind === 'tipo') return tag.value.label;
  if (tag.value.kind === 'ubicacion') return `${tag.value.district}${tag.value.area ? ` · ${tag.value.area}` : ''}`;
  return new Date(tag.value.iso).toLocaleString('es-CR', { dateStyle: 'short', timeStyle: 'short' });
}

function statusLabel(status: Entry['status']) { return { abierto: 'Abierto', en_proceso: 'En proceso', cerrado: 'Cerrado' }[status]; }
