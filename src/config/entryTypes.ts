import type { EntryType } from '../types';

export const entryTypeLabels: Record<EntryType, string> = {
  reporte: 'Reporte',
  nota: 'Nota',
};

export const requiredTags: Record<EntryType, string[]> = {
  reporte: ['tipo', 'tiempo'],
  nota: [],
};
