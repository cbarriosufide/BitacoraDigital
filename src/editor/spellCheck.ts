import nspell from 'nspell';
import type { Editor } from '@tiptap/core';
import { districts } from '../config/districts';

type SpellChecker = { correct(word: string): boolean; suggest(word: string): string[] };
let spanishSpell: SpellChecker | null = null;
const readyListeners = new Set<() => void>();
const locationNames = districts.flatMap((district) => [district.name, ...district.areas]).sort((a, b) => b.length - a.length);
const customCorrections: Record<string, string> = {
  vehiculo: 'vehículo', vehiculos: 'vehículos', transito: 'tránsito', ubicacion: 'ubicación', informacion: 'información', descripcion: 'descripción', observacion: 'observación', policia: 'policía', camara: 'cámara', vehciulo: 'vehículo', vehiuclo: 'vehículo', accidnete: 'accidente', estcaionado: 'estacionado', rudio: 'ruido', exesivo: 'excesivo', perosna: 'persona', sosprechosa: 'sospechosa', ubicaicon: 'ubicación', llamda: 'llamada', reportaod: 'reportado', reportdao: 'reportado',
};

// The dictionary is served as local app assets: no report text leaves the browser.
void Promise.all([
  fetch(`${import.meta.env.BASE_URL}dictionaries/spanish.aff`).then((response) => response.text()),
  fetch(`${import.meta.env.BASE_URL}dictionaries/spanish.dic`).then((response) => response.text()),
]).then(([aff, dic]) => {
  spanishSpell = nspell({ aff, dic });
  readyListeners.forEach((listener) => listener());
});

export function onSpellCheckerReady(listener: () => void): () => void {
  if (spanishSpell) listener();
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

export function isWordCorrect(word: string): boolean {
  return !spanishSpell || spanishSpell.correct(word);
}

export function getWordSuggestions(word: string): string[] {
  if (!spanishSpell || spanishSpell.correct(word)) return [];
  return spanishSpell.suggest(word).slice(0, 4);
}

export function getAutomaticCorrection(word: string): string | null {
  if (word.length < 3) return null;
  const normalized = normalize(word);
  const custom = customCorrections[normalized];
  if (custom) return preserveCase(word, custom);
  if (!spanishSpell || spanishSpell.correct(word)) return null;
  const suggestions = spanishSpell.suggest(word);
  const closeSuggestions = suggestions.filter((candidate) => levenshtein(normalized, normalize(candidate)) <= 1);
  if (!closeSuggestions.length) return null;
  return preserveCase(word, closeSuggestions[0]);
}

export function getLocationCorrection(beforeWord: string, word: { word: string; from: number; to: number }): { from: number; to: number; original: string; corrected: string } | null {
  const context = `${beforeWord} ${word.word}`.trim();
  const normalizedContext = normalizeText(context);
  const location = locationNames.find((name) => normalizedContext.endsWith(normalizeText(name)));
  if (!location) return null;

  const wordCount = location.trim().split(/\s+/).length;
  if (wordCount === 1) return { from: word.from, to: word.to, original: word.word, corrected: location };
  const prefix = beforeWord.match(new RegExp(`((?:[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+\\s+){${wordCount - 1}})$`))?.[1];
  if (!prefix) return null;
  return { from: word.from - prefix.length, to: word.to, original: `${prefix}${word.word}`, corrected: location };
}

export function getWordAtCursor(editor: Editor): { word: string; from: number; to: number } | null {
  const { from, to } = editor.state.selection;
  if (from !== to) return null;
  const resolved = editor.state.doc.resolve(from);
  const text = resolved.parent.textContent;
  const offset = resolved.parentOffset;
  const isWordCharacter = (character: string) => /[A-Za-zÁÉÍÓÚáéíóúÑñÜü]/.test(character);
  let start = offset;
  let end = offset;
  while (start > 0 && isWordCharacter(text[start - 1])) start -= 1;
  while (end < text.length && isWordCharacter(text[end])) end += 1;
  if (start === end) return null;
  return { word: text.slice(start, end), from: from - (offset - start), to: from + (end - offset) };
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function normalizeText(value: string): string {
  return normalize(value).replace(/\s+/g, ' ').trim();
}

function preserveCase(original: string, correction: string): string {
  return original[0] === original[0].toUpperCase() ? correction.charAt(0).toUpperCase() + correction.slice(1) : correction;
}

function levenshtein(first: string, second: string): number {
  const previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= second.length; column += 1) {
      const saved = previous[column];
      previous[column] = first[row - 1] === second[column - 1] ? diagonal : Math.min(previous[column] + 1, previous[column - 1] + 1, diagonal + 1);
      diagonal = saved;
    }
  }
  return previous[second.length];
}
