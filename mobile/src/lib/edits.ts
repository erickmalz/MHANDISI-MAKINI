// Pure edits on a project. Each returns a new project and never changes the old one.

import { newId, type Entry, type Project, type Stage } from './model';

type EntryFields = Omit<Entry, 'id'>;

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
  const stage: Stage = { id: newId(), name: name.trim(), entries: [] };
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
  const entry: Entry = { id: newId(), ...fields, note: fields.note.trim() };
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
      entries: s.entries.map((e) => (e.id === entryId ? { ...e, ...fields, note: fields.note.trim() } : e)),
    }),
    now,
  );
}

export function deleteEntry(p: Project, stageId: string, entryId: string, now = new Date()): Project {
  return mapStage(p, stageId, (s) => ({ ...s, entries: s.entries.filter((e) => e.id !== entryId) }), now);
}
