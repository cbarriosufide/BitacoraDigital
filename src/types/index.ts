export type TagKind = 'tipo' | 'tiempo' | 'ubicacion';
export type EntryType = 'reporte' | 'nota';
export type EntryKind = 'incidente' | 'seguimiento';
export type Status = 'abierto' | 'en_proceso' | 'cerrado';

export type TypeTagValue = { kind: 'tipo'; id: string; label: string };
export type TimeTagValue = { kind: 'tiempo'; iso: string };
export type LocationTagValue = { kind: 'ubicacion'; district: string; area?: string };
export type TagValue = TypeTagValue | TimeTagValue | LocationTagValue;

export type EntryTag = { kind: TagKind; value: TagValue; position: number };
export type Entry = {
  id: string;
  caseId?: string;
  kind?: EntryKind;
  parentId?: string;
  nextFollowUpAt?: string;
  type: EntryType;
  text: string;
  content: Record<string, unknown>;
  tags: EntryTag[];
  occurredAt: string | null;
  loggedAt: string;
  operator: string;
  status: Status;
};
