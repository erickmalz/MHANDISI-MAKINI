// The whole data model. Money is whole Tanzanian shillings stored as integers.

export type EntryKind = 'in' | 'out';

export interface Entry {
  id: string;
  kind: EntryKind;
  /** Whole TZS, always positive. `kind` says which way the money went. */
  amount: number;
  /** ISO date, yyyy-mm-dd. */
  date: string;
  note: string;
}

export interface Stage {
  id: string;
  name: string;
  /** Optional planned cost for the stage, whole TZS. */
  budget?: number;
  entries: Entry[];
}

export interface Project {
  id: string;
  name: string;
  client?: string;
  location?: string;
  createdAt: string;
  updatedAt: string;
  stages: Stage[];
}

export interface Summary {
  received: number;
  spent: number;
  left: number;
}

export function newId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${rand}`;
}

export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function stageSummary(stage: Stage): Summary {
  let received = 0;
  let spent = 0;
  for (const e of stage.entries) {
    if (e.kind === 'in') received += e.amount;
    else spent += e.amount;
  }
  return { received, spent, left: received - spent };
}

export function projectSummary(project: Project): Summary {
  let received = 0;
  let spent = 0;
  for (const s of project.stages) {
    const sum = stageSummary(s);
    received += sum.received;
    spent += sum.spent;
  }
  return { received, spent, left: received - spent };
}

export function createProject(
  fields: { name: string; client?: string; location?: string },
  now = new Date(),
): Project {
  const iso = now.toISOString();
  return {
    id: newId(),
    name: fields.name.trim(),
    client: fields.client?.trim() || undefined,
    location: fields.location?.trim() || undefined,
    createdAt: iso,
    updatedAt: iso,
    stages: [],
  };
}

/** Entries newest first, then by most recently added. */
export function sortedEntries(entries: Entry[]): Entry[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.date === b.e.date ? b.i - a.i : a.e.date < b.e.date ? 1 : -1))
    .map((x) => x.e);
}
