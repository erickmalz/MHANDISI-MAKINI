// The shareable project file: one JSON document per project.
// Kept free of Expo imports so it can be tested in plain Node.

import type { Agreement, Entry, Extra, Project, Stage } from './model';

export const FILE_EXTENSION = 'mmproject';
export const FILE_FORMAT = 'mhandisi-makini/project';
/** 2 added subcontractor agreements. Version 1 files still open; their stages just have none. */
export const FILE_VERSION = 2;

interface ProjectFile {
  format: typeof FILE_FORMAT;
  version: typeof FILE_VERSION;
  exportedAt: string;
  project: Project;
}

export function serializeProject(project: Project, now = new Date()): string {
  const doc: ProjectFile = {
    format: FILE_FORMAT,
    version: FILE_VERSION,
    exportedAt: now.toISOString(),
    project,
  };
  return JSON.stringify(doc, null, 2);
}

export class ProjectFileError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, what: string): string => {
  if (typeof v !== 'string' || v.length === 0) throw new ProjectFileError(`Missing ${what}.`);
  return v;
};
const optStr = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
const wholeAmount = (v: unknown, what: string): number => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0)
    throw new ProjectFileError(`${what} is not a valid amount.`);
  return v;
};

function readEntry(v: unknown): Entry {
  if (!isObj(v)) throw new ProjectFileError('An entry is damaged.');
  if (v.kind !== 'in' && v.kind !== 'out') throw new ProjectFileError('An entry has no direction.');
  const entry: Entry = {
    id: str(v.id, 'entry ID'),
    kind: v.kind,
    amount: wholeAmount(v.amount, 'An entry'),
    date: str(v.date, 'entry date'),
    note: typeof v.note === 'string' ? v.note : '',
  };
  const agreementId = optStr(v.agreementId);
  if (entry.kind === 'out' && agreementId) entry.agreementId = agreementId;
  return entry;
}

function readExtra(v: unknown): Extra {
  if (!isObj(v)) throw new ProjectFileError('An extra on an agreement is damaged.');
  return {
    id: str(v.id, 'extra ID'),
    amount: wholeAmount(v.amount, 'An extra'),
    date: str(v.date, 'extra date'),
    note: typeof v.note === 'string' ? v.note : '',
  };
}

function readAgreement(v: unknown): Agreement {
  if (!isObj(v)) throw new ProjectFileError('A subcontractor agreement is damaged.');
  const a: Agreement = {
    id: str(v.id, 'agreement ID'),
    subcontractor: str(v.subcontractor, 'subcontractor name'),
    work: typeof v.work === 'string' ? v.work : '',
    amount: wholeAmount(v.amount, 'An agreement'),
    date: str(v.date, 'agreement date'),
    note: typeof v.note === 'string' ? v.note : '',
    extras: Array.isArray(v.extras) ? v.extras.map(readExtra) : [],
  };
  const phone = optStr(v.phone);
  if (phone) a.phone = phone;
  return a;
}

function readStage(v: unknown): Stage {
  if (!isObj(v)) throw new ProjectFileError('A stage is damaged.');
  if (!Array.isArray(v.entries)) throw new ProjectFileError('A stage has no entries list.');
  const stage: Stage = {
    id: str(v.id, 'stage ID'),
    name: str(v.name, 'stage name'),
    entries: v.entries.map(readEntry),
    agreements: Array.isArray(v.agreements) ? v.agreements.map(readAgreement) : [],
  };
  // A payment can only point at an agreement on the same stage.
  const ids = new Set(stage.agreements.map((a) => a.id));
  for (const e of stage.entries) if (e.agreementId && !ids.has(e.agreementId)) delete e.agreementId;
  if (v.budget !== undefined && v.budget !== null) stage.budget = wholeAmount(v.budget, 'A stage budget');
  return stage;
}

/** Checks a project object field by field and returns a clean copy. */
export function validateProject(v: unknown): Project {
  if (!isObj(v)) throw new ProjectFileError('The project is damaged.');
  if (!Array.isArray(v.stages)) throw new ProjectFileError('The project has no stages list.');
  return {
    id: str(v.id, 'project ID'),
    name: str(v.name, 'project name'),
    client: optStr(v.client),
    location: optStr(v.location),
    createdAt: str(v.createdAt, 'created date'),
    updatedAt: str(v.updatedAt, 'updated date'),
    stages: v.stages.map(readStage),
  };
}

/** Reads a shared project file. Throws ProjectFileError with a plain-language reason. */
export function parseProjectFile(text: string): Project {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new ProjectFileError("This isn't a Mhandisi Makini project file.");
  }
  if (!isObj(doc) || doc.format !== FILE_FORMAT)
    throw new ProjectFileError("This isn't a Mhandisi Makini project file.");
  if (typeof doc.version !== 'number' || doc.version > FILE_VERSION)
    throw new ProjectFileError('This file was made by a newer version of the app. Update the app and try again.');
  return validateProject(doc.project);
}

/** A safe file name: "Masaki House Phase 2" -> "Masaki-House-Phase-2.mmproject". */
export function exportFileName(project: Project): string {
  const base = project.name
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'project'}.${FILE_EXTENSION}`;
}
