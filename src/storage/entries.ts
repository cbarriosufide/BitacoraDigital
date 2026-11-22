import type { Entry, Status } from '../types';

const storageKey = 'bitacora-muni-entries';
const operators = ['Operador/a 01', 'Operador/a 02', 'Supervisión'];

const seedEntries: Entry[] = [
  { id: 'seed-1', type: 'reporte', text: 'Vehículo bloqueando una entrada', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'vehiculo-mal-estacionado', label: 'Vehículo mal estacionado' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-18T08:20:00' }, position: 1 }], occurredAt: '2025-02-18T08:20:00', loggedAt: '2025-02-18T08:21:00', operator: operators[0], status: 'abierto' },
  { id: 'seed-2', type: 'reporte', text: 'Llamada por ruido en la vía pública', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'ruido-excesivo', label: 'Ruido excesivo' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-18T07:45:00' }, position: 1 }], occurredAt: '2025-02-18T07:45:00', loggedAt: '2025-02-18T07:50:00', operator: operators[1], status: 'en_proceso' },
  { id: 'seed-3', type: 'nota', text: 'Cambio de turno realizado sin novedades', content: { type: 'doc' }, tags: [], occurredAt: null, loggedAt: '2025-02-18T06:00:00', operator: operators[0], status: 'cerrado' },
  { id: 'seed-4', type: 'reporte', text: 'Accidente leve, se solicita apoyo', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'accidente-transito', label: 'Accidente de tránsito' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-17T22:10:00' }, position: 1 }], occurredAt: '2025-02-17T22:10:00', loggedAt: '2025-02-17T22:12:00', operator: operators[2], status: 'cerrado' },
  { id: 'seed-5', type: 'reporte', text: 'Persona sospechosa observada cerca del parque', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'persona-sospechosa', label: 'Persona sospechosa' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-17T20:35:00' }, position: 1 }], occurredAt: '2025-02-17T20:35:00', loggedAt: '2025-02-17T20:38:00', operator: operators[1], status: 'abierto' },
  { id: 'seed-6', type: 'nota', text: 'Se verificó el funcionamiento de la radio principal', content: { type: 'doc' }, tags: [], occurredAt: null, loggedAt: '2025-02-17T18:00:00', operator: operators[0], status: 'cerrado' },
  { id: 'seed-7', type: 'reporte', text: 'Reporte de robo recibido por llamada', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'robo', label: 'Robo' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-17T16:15:00' }, position: 1 }], occurredAt: '2025-02-17T16:15:00', loggedAt: '2025-02-17T16:17:00', operator: operators[2], status: 'en_proceso' },
  { id: 'seed-8', type: 'reporte', text: 'Vehículo detenido en zona de carga', content: { type: 'doc' }, tags: [{ kind: 'tipo', value: { kind: 'tipo', id: 'vehiculo-mal-estacionado', label: 'Vehículo mal estacionado' }, position: 0 }, { kind: 'tiempo', value: { kind: 'tiempo', iso: '2025-02-17T14:40:00' }, position: 1 }], occurredAt: '2025-02-17T14:40:00', loggedAt: '2025-02-17T14:42:00', operator: operators[1], status: 'cerrado' },
];

export function loadEntries(): Entry[] {
  const saved = localStorage.getItem(storageKey);
  if (!saved) { localStorage.setItem(storageKey, JSON.stringify(seedEntries)); return seedEntries; }
  try { return (JSON.parse(saved) as Partial<Entry>[]).map((entry) => ({ ...entry, caseId: entry.caseId ?? entry.id!, kind: entry.kind ?? 'incidente' })) as Entry[]; } catch { return seedEntries; }
}

export function saveEntries(entries: Entry[]): void { localStorage.setItem(storageKey, JSON.stringify(entries)); }
export { operators };
