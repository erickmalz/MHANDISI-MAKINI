// Pure edits on a project. Each returns a new project and never changes the old one.

import { newId, type Agreement, type Entry, type Extra, type Project, type Stage } from './model';

type EntryFields = Omit<Entry, 'id'>;
/** The agreement's own fields. Its extras are changed with the extra edits below. */
type AgreementFields = Omit<Agreement, 'id' | 'extras'>;
type ExtraFields = Omit<Extra, 'id'>;

/** A clean entry: trimmed note, and a payment link only on money out. */
function cleanEntry(id: string, fields: EntryFields): Entry {
  const entry: Entry = { id, kind: fields.kind, amount: fields.amount, date: fields.date, note: fields.note.trim() };
  if (fields.kind === 'out' && fields.agreementId) entry.agreementId = fields.agreementId;
  return entry;
}

function cleanAgreement(id: string, fields: AgreementFields, extras: Extra[]): Agreement {
  const a: Agreement = {
    id,
    subcontractor: fields.subcontractor.trim().replace(/\s+/g, ' '),
    work: fields.work.trim(),
    amount: fields.amount,
    date: fields.date,
    note: fields.note.trim(),
    extras,
  };
  const phone = fields.phone?.trim();
  if (phone) a.phone = phone;
  return a;
}

const touch = (p: Project, stages: Stage[], now: Date): Project => ({
  ...p,
  stages,
  updatedAt: now.toISOString(),
});

const mapStage = (p: Project, stageId: string, fn: (s: Stage) => Stage, now: Date): Project =>
  touch(p, p.stages.map((s) => (s.id === stageId ? fn(s) : s)), now);

export function editProjectDetails(
  p: Project,
  fields: { name: string; client?: string; location?: string },
  now = new Date(),
): Project {
  return {
    ...p,
    name: fields.name.trim(),
    client: fields.client?.trim() || undefined,
    location: fields.location?.trim() || undefined,
    updatedAt: now.toISOString(),
  };
}

export function addStage(p: Project, name: string, budget?: number, now = new Date()): Project {
  const stage: Stage = { id: newId(), name: name.trim(), entries: [], agreements: [] };
  if (budget !== undefined) stage.budget = budget;
  return touch(p, [...p.stages, stage], now);
}

export function editStage(
  p: Project,
  stageId: string,
  fields: { name: string; budget?: number },
  now = new Date(),
): Project {
  return mapStage(
    p,
    stageId,
    (s) => {
      const next: Stage = { ...s, name: fields.name.trim() };
      if (fields.budget === undefined) delete next.budget;
      else next.budget = fields.budget;
      return next;
    },
    now,
  );
}

export function deleteStage(p: Project, stageId: string, now = new Date()): Project {
  return touch(p, p.stages.filter((s) => s.id !== stageId), now);
}

export function moveStage(p: Project, stageId: string, dir: -1 | 1, now = new Date()): Project {
  const i = p.stages.findIndex((s) => s.id === stageId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= p.stages.length) return p;
  const stages = [...p.stages];
  [stages[i], stages[j]] = [stages[j], stages[i]];
  return touch(p, stages, now);
}

export function addEntry(p: Project, stageId: string, fields: EntryFields, now = new Date()): Project {
  const entry = cleanEntry(newId(), fields);
  return mapStage(p, stageId, (s) => ({ ...s, entries: [...s.entries, entry] }), now);
}

export function editEntry(
  p: Project,
  stageId: string,
  entryId: string,
  fields: EntryFields,
  now = new Date(),
): Project {
  return mapStage(
    p,
    stageId,
    (s) => ({
      ...s,
      entries: s.entries.map((e) => (e.id === entryId ? cleanEntry(e.id, fields) : e)),
    }),
    now,
  );
}

export function deleteEntry(p: Project, stageId: string, entryId: string, now = new Date()): Project {
  return mapStage(p, stageId, (s) => ({ ...s, entries: s.entries.filter((e) => e.id !== entryId) }), now);
}

export function addAgreement(p: Project, stageId: string, fields: AgreementFields, now = new Date()): Project {
  const agreement = cleanAgreement(newId(), fields, []);
  return mapStage(p, stageId, (s) => ({ ...s, agreements: [...s.agreements, agreement] }), now);
}

export function editAgreement(
  p: Project,
  stageId: string,
  agreementId: string,
  fields: AgreementFields,
  now = new Date(),
): Project {
  return mapStage(
    p,
    stageId,
    (s) => ({ ...s, agreements: s.agreements.map((a) => (a.id === agreementId ? cleanAgreement(a.id, fields, a.extras) : a)) }),
    now,
  );
}

/** Removes an agreement. Its payments stay as plain money out. */
export function deleteAgreement(p: Project, stageId: string, agreementId: string, now = new Date()): Project {
  return mapStage(
    p,
    stageId,
    (s) => ({
      ...s,
      agreements: s.agreements.filter((a) => a.id !== agreementId),
      entries: s.entries.map((e) => {
        if (e.agreementId !== agreementId) return e;
        const rest = { ...e };
        delete rest.agreementId;
        return rest;
      }),
    }),
    now,
  );
}

const mapAgreement = (
  p: Project,
  stageId: string,
  agreementId: string,
  fn: (a: Agreement) => Agreement,
  now: Date,
): Project =>
  mapStage(p, stageId, (s) => ({ ...s, agreements: s.agreements.map((a) => (a.id === agreementId ? fn(a) : a)) }), now);

const cleanExtra = (id: string, f: ExtraFields): Extra => ({ id, amount: f.amount, date: f.date, note: f.note.trim() });

export function addExtra(p: Project, stageId: string, agreementId: string, fields: ExtraFields, now = new Date()): Project {
  const extra = cleanExtra(newId(), fields);
  return mapAgreement(p, stageId, agreementId, (a) => ({ ...a, extras: [...a.extras, extra] }), now);
}

export function editExtra(
  p: Project,
  stageId: string,
  agreementId: string,
  extraId: string,
  fields: ExtraFields,
  now = new Date(),
): Project {
  return mapAgreement(
    p,
    stageId,
    agreementId,
    (a) => ({ ...a, extras: a.extras.map((x) => (x.id === extraId ? cleanExtra(x.id, fields) : x)) }),
    now,
  );
}

export function deleteExtra(p: Project, stageId: string, agreementId: string, extraId: string, now = new Date()): Project {
  return mapAgreement(p, stageId, agreementId, (a) => ({ ...a, extras: a.extras.filter((x) => x.id !== extraId) }), now);
}
