export type AutoSuggestion =
  | { key: string; kind: 'tipo'; title: string; detail: string; match: string; attrs: { kind: 'tipo'; id: string; label: string } }
  | { key: string; kind: 'tiempo'; title: string; detail: string; match: string; replacementPrefix?: string; attrs: { kind: 'tiempo'; iso: string } }
  | { key: string; kind: 'ubicacion'; title: string; detail: string; match: string; attrs: { kind: 'ubicacion'; district: string; area?: string } };

import { districts } from '../config/districts';

type IncidentRule = { id: string; label: string; words: string[] };

// These rules are intentionally visible and editable: they are the first vocabulary
// to expand when operators show us how people actually write reports.
const incidentRules: IncidentRule[] = [
  { id: 'vehiculo-mal-estacionado', label: 'Vehículo mal estacionado', words: ['mal estacionado', 'mal parqueado', 'bloqueando', 'obstruye', 'zona de carga'] },
  { id: 'ruido-excesivo', label: 'Ruido excesivo', words: ['ruido', 'bulla', 'musica alta', 'música alta', 'escandalo', 'escándalo'] },
  { id: 'persona-sospechosa', label: 'Persona sospechosa', words: ['persona sospechosa', 'sospechoso', 'merodeando'] },
  { id: 'robo', label: 'Robo', words: ['robo', 'asalto', 'asaltaron', 'hurto'] },
  { id: 'accidente-transito', label: 'Accidente de tránsito', words: ['accidente', 'choque', 'colision', 'colisión'] },
];

export function detectAutoTagSuggestions(text: string): AutoSuggestion[] {
  const normalized = normalize(text);
  const suggestions: AutoSuggestion[] = [];
  const incident = incidentRules.map((rule) => ({ rule, match: rule.words.find((word) => normalized.includes(normalize(word))) })).find((item) => item.match);
  if (incident?.match) suggestions.push({ key: `tipo:${incident.rule.id}`, kind: 'tipo', title: `Tipo detectado: ${incident.rule.label}`, detail: 'Encontrado por palabras clave', match: findOriginalText(text, incident.match), attrs: { kind: 'tipo', id: incident.rule.id, label: incident.rule.label } });

  // Prefer an explicit district mention when an area name is shared by districts.
  const district = districts.find((item) => normalized.includes(normalize(item.name)))
    ?? districts.find((item) => item.areas.some((area) => normalized.includes(normalize(area))));
  if (district) {
    const area = district.areas.find((item) => normalized.includes(normalize(item)));
    const match = area ?? district.name;
    suggestions.push({ key: `ubicacion:${district.name}:${area ?? ''}`, kind: 'ubicacion', title: `Ubicación detectada: ${district.name}${area ? ` · ${area}` : ''}`, detail: 'Encontrada en el texto', match: findOriginalText(text, match), attrs: { kind: 'ubicacion', district: district.name, ...(area ? { area } : {}) } });
  }

  const time = parseTime(text);
  if (time) suggestions.push({ key: `tiempo:${time.iso}`, kind: 'tiempo', title: `Hora detectada: ${time.display}`, detail: 'Encontrada en el texto', match: time.match, ...(time.replacementPrefix ? { replacementPrefix: time.replacementPrefix } : {}), attrs: { kind: 'tiempo', iso: time.iso } });
  return suggestions;
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function parseTime(text: string): { iso: string; display: string; match: string; replacementPrefix?: string } | null {
  const relative = normalize(text).match(/hace\s+(\d{1,3})\s+minutos?/);
  if (relative) {
    const date = new Date(Date.now() - Number(relative[1]) * 60_000);
    return { iso: date.toISOString(), display: date.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' }), match: relative[0], replacementPrefix: 'a las ' };
  }

  const match = normalize(text).match(/(?:a\s+las?|alrededor\s+de\s+las?|aproximadamente\s+las?)\s+(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const meridiem = match[3]?.replace(/\s/g, '');
  if (meridiem?.startsWith('p') && hours < 12) hours += 12;
  if (meridiem?.startsWith('a') && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  // Keep phrases such as "a las" and "alrededor de las" in the sentence;
  // only the clock value is replaced by the atomic time tag.
  const valueMatch = match[0].match(/\d{1,2}(?::\d{2})?\s*(?:a\.?\s*m\.?|p\.?\s*m\.?)?$/i);
  return { iso: date.toISOString(), display: date.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' }), match: valueMatch?.[0].trim() ?? match[0] };
}

function findOriginalText(text: string, wanted: string): string {
  const directIndex = text.toLocaleLowerCase().indexOf(wanted.toLocaleLowerCase());
  if (directIndex >= 0) return text.slice(directIndex, directIndex + wanted.length);
  const normalizedIndex = normalize(text).indexOf(normalize(wanted));
  return normalizedIndex >= 0 ? text.slice(normalizedIndex, normalizedIndex + wanted.length) : wanted;
}
