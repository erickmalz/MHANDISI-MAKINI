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
  /** Only on "out" entries: the subcontractor agreement this payment is made against. */
  agreementId?: string;
}

/** Extra work agreed later with the same subcontractor, on top of the original price. */
export interface Extra {
  id: string;
  /** Whole TZS. */
  amount: number;
  /** ISO date the extra was agreed. */
  date: string;
  /** What the extra work is. */
  note: string;
}

/** What was agreed with a subcontractor for work on one stage. */
export interface Agreement {
  id: string;
  /** The subcontractor's name, e.g. "Juma Mussa". */
  subcontractor: string;
  phone?: string;
  /** The work agreed, e.g. "Ground floor masonry". */
  work: string;
  /** The original agreed price, whole TZS. Extras are added on top. */
  amount: number;
  /** ISO date the price was agreed, yyyy-mm-dd. */
  date: string;
  note: string;
  extras: Extra[];
}

export interface Stage {
  id: string;
  name: string;
  /** Optional planned cost for the stage, whole TZS. */
  budget?: number;
  entries: Entry[];
  agreements: Agreement[];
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

// ---------- Subcontractor agreements ----------

export interface AgreementSummary {
  /** The original price. */
  original: number;
  /** Sum of the extras. */
  extras: number;
  /** original + extras. */
  agreed: number;
  paid: number;
  /** agreed − paid. Negative means overpaid. */
  balance: number;
}

/** What is still owed to subcontractors. Overpayments don't reduce what is owed to others. */
export interface Commitments {
  agreed: number;
  paid: number;
  owed: number;
  overpaid: number;
}

export function agreementPayments(stage: Stage, agreementId: string): Entry[] {
  return stage.entries.filter((e) => e.kind === 'out' && e.agreementId === agreementId);
}

export function agreementSummary(stage: Stage, agreement: Agreement): AgreementSummary {
  const paid = agreementPayments(stage, agreement.id).reduce((sum, e) => sum + e.amount, 0);
  const extras = agreement.extras.reduce((sum, x) => sum + x.amount, 0);
  const agreed = agreement.amount + extras;
  return { original: agreement.amount, extras, agreed, paid, balance: agreed - paid };
}

const addCommitment = (c: Commitments, a: AgreementSummary): Commitments => ({
  agreed: c.agreed + a.agreed,
  paid: c.paid + a.paid,
  owed: c.owed + Math.max(a.balance, 0),
  overpaid: c.overpaid + Math.max(-a.balance, 0),
});

const NO_COMMITMENTS: Commitments = { agreed: 0, paid: 0, owed: 0, overpaid: 0 };

export function stageCommitments(stage: Stage): Commitments {
  return stage.agreements.reduce((c, a) => addCommitment(c, agreementSummary(stage, a)), NO_COMMITMENTS);
}

export function projectCommitments(project: Project): Commitments {
  return project.stages.reduce((c, s) => {
    const sc = stageCommitments(s);
    return {
      agreed: c.agreed + sc.agreed,
      paid: c.paid + sc.paid,
      owed: c.owed + sc.owed,
      overpaid: c.overpaid + sc.overpaid,
    };
  }, NO_COMMITMENTS);
}

export interface SubcontractorLine {
  stageId: string;
  stageName: string;
  agreement: Agreement;
  summary: AgreementSummary;
}

export interface SubcontractorGroup {
  /** The name as first written in the project. */
  name: string;
  phone?: string;
  lines: SubcontractorLine[];
  total: Commitments;
}

/** Matches "juma  mussa" with "Juma Mussa". */
export const subcontractorKey = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** Every agreement in the project, grouped by subcontractor, in stage order. */
export function subcontractorGroups(project: Project): SubcontractorGroup[] {
  const groups = new Map<string, SubcontractorGroup>();
  for (const stage of project.stages) {
    for (const agreement of stage.agreements) {
      const key = subcontractorKey(agreement.subcontractor);
      let g = groups.get(key);
      if (!g) {
        g = { name: agreement.subcontractor.trim(), lines: [], total: NO_COMMITMENTS };
        groups.set(key, g);
      }
      if (!g.phone && agreement.phone) g.phone = agreement.phone;
      const summary = agreementSummary(stage, agreement);
      g.lines.push({ stageId: stage.id, stageName: stage.name, agreement, summary });
      g.total = addCommitment(g.total, summary);
    }
  }
  return [...groups.values()];
}

/** Distinct subcontractor names already used in the project, for quick picking. */
export function knownSubcontractors(project: Project): { name: string; phone?: string }[] {
  return subcontractorGroups(project).map((g) => ({ name: g.name, phone: g.phone }));
}
