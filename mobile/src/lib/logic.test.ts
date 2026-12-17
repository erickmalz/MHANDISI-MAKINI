import { describe, expect, it } from 'vitest';
import {
  addAgreement,
  addEntry,
  addExtra,
  addStage,
  deleteAgreement,
  deleteEntry,
  deleteExtra,
  deleteStage,
  editAgreement,
  editEntry,
  editExtra,
  editStage,
  moveStage,
} from './edits';
import { formatDate, formatTzs, isValidIsoDate, parseAmount } from './format';
import {
  agreementSummary,
  createProject,
  projectCommitments,
  projectSummary,
  sortedEntries,
  stageCommitments,
  stageSummary,
  subcontractorGroups,
} from './model';
import { exportFileName, parseProjectFile, ProjectFileError, serializeProject } from './projectFile';

const now = new Date('2026-12-17T08:00:00Z');

function sample() {
  let p = createProject({ name: 'Masaki House', client: ' Mr Juma ', location: '' }, now);
  p = addStage(p, 'Foundation', 5_000_000, now);
  p = addStage(p, 'Walls', undefined, now);
  const [f, w] = p.stages;
  p = addEntry(p, f.id, { kind: 'in', amount: 3_000_000, date: '2026-12-01', note: 'Deposit' }, now);
  p = addEntry(p, f.id, { kind: 'out', amount: 1_200_000, date: '2026-12-03', note: 'Cement' }, now);
  p = addEntry(p, w.id, { kind: 'in', amount: 500_000, date: '2026-12-05', note: '' }, now);
  p = addEntry(p, w.id, { kind: 'out', amount: 800_000, date: '2026-12-06', note: 'Blocks' }, now);
  return p;
}

describe('summaries', () => {
  it('adds money in and out per stage and for the project', () => {
    const p = sample();
    expect(stageSummary(p.stages[0])).toEqual({ received: 3_000_000, spent: 1_200_000, left: 1_800_000 });
    expect(stageSummary(p.stages[1])).toEqual({ received: 500_000, spent: 800_000, left: -300_000 });
    expect(projectSummary(p)).toEqual({ received: 3_500_000, spent: 2_000_000, left: 1_500_000 });
  });

  it('is zero for an empty project', () => {
    expect(projectSummary(createProject({ name: 'X' }, now))).toEqual({ received: 0, spent: 0, left: 0 });
  });
});

describe('edits', () => {
  it('trims fields and drops empty optional ones', () => {
    const p = sample();
    expect(p.client).toBe('Mr Juma');
    expect(p.location).toBeUndefined();
  });

  it('edits and deletes entries without changing the original', () => {
    const p = sample();
    const stage = p.stages[0];
    const cement = stage.entries[1];
    const edited = editEntry(p, stage.id, cement.id, { ...cement, amount: 1_000_000 }, now);
    expect(stageSummary(edited.stages[0]).spent).toBe(1_000_000);
    expect(stageSummary(p.stages[0]).spent).toBe(1_200_000);
    const removed = deleteEntry(edited, stage.id, cement.id, now);
    expect(removed.stages[0].entries).toHaveLength(1);
  });

  it('edits, reorders and deletes stages', () => {
    let p = sample();
    p = editStage(p, p.stages[0].id, { name: 'Foundations' }, now);
    expect(p.stages[0].name).toBe('Foundations');
    expect(p.stages[0].budget).toBeUndefined();
    p = moveStage(p, p.stages[1].id, -1, now);
    expect(p.stages.map((s) => s.name)).toEqual(['Walls', 'Foundations']);
    expect(moveStage(p, p.stages[0].id, -1, now)).toBe(p);
    p = deleteStage(p, p.stages[0].id, now);
    expect(p.stages.map((s) => s.name)).toEqual(['Foundations']);
  });

  it('sorts entries newest first', () => {
    const p = sample();
    expect(sortedEntries(p.stages[0].entries).map((e) => e.note)).toEqual(['Cement', 'Deposit']);
  });
});

describe('formatting', () => {
  it('formats shillings', () => {
    expect(formatTzs(150000)).toBe('TZS 150,000');
    expect(formatTzs(0)).toBe('TZS 0');
    expect(formatTzs(-2500)).toBe('-TZS 2,500');
  });

  it('reads typed amounts', () => {
    expect(parseAmount('150,000')).toBe(150000);
    expect(parseAmount(' TZS 1 200 ')).toBe(1200);
    expect(parseAmount('12a')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
  });

  it('formats and checks dates', () => {
    expect(formatDate('2026-09-06')).toBe('06 Sep 2026');
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('06/09/2026')).toBe(false);
  });
});

describe('project file', () => {
  it('round-trips a project exactly', () => {
    const p = sample();
    expect(parseProjectFile(serializeProject(p, now))).toEqual(p);
  });

  it('rejects files that are not project files', () => {
    expect(() => parseProjectFile('hello')).toThrow(ProjectFileError);
    expect(() => parseProjectFile('{"format":"other"}')).toThrow(ProjectFileError);
  });

  it('rejects newer versions and damaged amounts', () => {
    const doc = JSON.parse(serializeProject(sample(), now));
    expect(() => parseProjectFile(JSON.stringify({ ...doc, version: 99 }))).toThrow(/newer version/);
    doc.project.stages[0].entries[0].amount = -5;
    expect(() => parseProjectFile(JSON.stringify(doc))).toThrow(/not a valid amount/);
  });

  it('makes a safe file name', () => {
    const p = { ...sample(), name: 'Masaki House / Phase 2!' };
    expect(exportFileName(p)).toBe('Masaki-House-Phase-2.mmproject');
  });
});

describe('subcontractor agreements', () => {
  function withAgreements() {
    let p = sample();
    const f = p.stages[0];
    const w = p.stages[1];
    p = addAgreement(p, f.id, { subcontractor: ' Juma  Mussa ', phone: '0712 000 000', work: 'Foundation masonry', amount: 2_000_000, date: '2026-11-30', note: '' }, now);
    p = addAgreement(p, f.id, { subcontractor: 'Asha Steel', work: 'Steel fixing', amount: 600_000, date: '2026-11-30', note: '' }, now);
    p = addAgreement(p, w.id, { subcontractor: 'juma mussa', work: 'Walls', amount: 1_500_000, date: '2026-12-04', note: '' }, now);
    const [juma, asha] = p.stages[0].agreements;
    p = addEntry(p, f.id, { kind: 'out', amount: 700_000, date: '2026-12-07', note: 'Juma advance', agreementId: juma.id }, now);
    p = addEntry(p, f.id, { kind: 'out', amount: 650_000, date: '2026-12-08', note: 'Asha full', agreementId: asha.id }, now);
    return p;
  }

  it('works out agreed, paid and balance, with extras on top', () => {
    let p = withAgreements();
    const stage = p.stages[0];
    const juma = stage.agreements[0];
    expect(juma.subcontractor).toBe('Juma Mussa');
    expect(agreementSummary(stage, juma)).toEqual({ original: 2_000_000, extras: 0, agreed: 2_000_000, paid: 700_000, balance: 1_300_000 });
    p = addExtra(p, stage.id, juma.id, { amount: 250_000, date: '2026-12-10', note: ' Extra footing ' }, now);
    const after = p.stages[0];
    expect(after.agreements[0].extras[0].note).toBe('Extra footing');
    expect(agreementSummary(after, after.agreements[0])).toMatchObject({ extras: 250_000, agreed: 2_250_000, balance: 1_550_000 });
    p = editExtra(p, stage.id, juma.id, after.agreements[0].extras[0].id, { amount: 300_000, date: '2026-12-10', note: 'Extra footing' }, now);
    expect(agreementSummary(p.stages[0], p.stages[0].agreements[0]).agreed).toBe(2_300_000);
    p = deleteExtra(p, stage.id, juma.id, p.stages[0].agreements[0].extras[0].id, now);
    expect(p.stages[0].agreements[0].extras).toHaveLength(0);
  });

  it('counts payments as money spent too', () => {
    const p = withAgreements();
    expect(stageSummary(p.stages[0]).spent).toBe(1_200_000 + 700_000 + 650_000);
  });

  it('adds up what is owed, keeping overpayments apart', () => {
    const p = withAgreements();
    expect(stageCommitments(p.stages[0])).toEqual({ agreed: 2_600_000, paid: 1_350_000, owed: 1_300_000, overpaid: 50_000 });
    expect(projectCommitments(p)).toEqual({ agreed: 4_100_000, paid: 1_350_000, owed: 2_800_000, overpaid: 50_000 });
  });

  it('groups a subcontractor across stages by name', () => {
    const groups = subcontractorGroups(withAgreements());
    expect(groups.map((g) => g.name)).toEqual(['Juma Mussa', 'Asha Steel']);
    expect(groups[0].lines.map((l) => l.stageName)).toEqual(['Foundation', 'Walls']);
    expect(groups[0].phone).toBe('0712 000 000');
    expect(groups[0].total.owed).toBe(2_800_000);
  });

  it('drops the payment link when a record becomes money in', () => {
    let p = withAgreements();
    const pay = p.stages[0].entries.find((e) => e.agreementId)!;
    p = editEntry(p, p.stages[0].id, pay.id, { ...pay, kind: 'in' }, now);
    expect(p.stages[0].entries.find((e) => e.id === pay.id)!.agreementId).toBeUndefined();
  });

  it('keeps payments as plain money out when an agreement is deleted', () => {
    let p = withAgreements();
    const juma = p.stages[0].agreements[0];
    p = deleteAgreement(p, p.stages[0].id, juma.id, now);
    expect(p.stages[0].agreements).toHaveLength(1);
    expect(p.stages[0].entries.some((e) => e.agreementId === juma.id)).toBe(false);
    expect(stageSummary(p.stages[0]).spent).toBe(2_550_000);
  });

  it('edits an agreement without losing its extras', () => {
    let p = withAgreements();
    const juma = p.stages[0].agreements[0];
    p = addExtra(p, p.stages[0].id, juma.id, { amount: 100_000, date: '2026-12-10', note: 'More' }, now);
    p = editAgreement(p, p.stages[0].id, juma.id, { subcontractor: 'Juma Mussa', work: 'Masonry', amount: 1_900_000, date: '2026-11-30', note: '' }, now);
    expect(p.stages[0].agreements[0].extras).toHaveLength(1);
    expect(p.stages[0].agreements[0].phone).toBeUndefined();
  });

  it('round-trips agreements and opens old files without them', () => {
    const p = withAgreements();
    expect(parseProjectFile(serializeProject(p, now))).toEqual(p);
    const old = JSON.parse(serializeProject(sample(), now));
    old.version = 1;
    for (const s of old.project.stages) delete s.agreements;
    old.project.stages[0].entries[0].agreementId = 'missing';
    const read = parseProjectFile(JSON.stringify(old));
    expect(read.stages.every((s) => s.agreements.length === 0)).toBe(true);
    expect(read.stages[0].entries[0].agreementId).toBeUndefined();
  });
});
