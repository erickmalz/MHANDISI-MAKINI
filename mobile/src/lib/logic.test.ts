import { describe, expect, it } from 'vitest';
import { addEntry, addStage, deleteEntry, deleteStage, editEntry, editStage, moveStage } from './edits';
import { formatDate, formatTzs, isValidIsoDate, parseAmount } from './format';
import { createProject, projectSummary, sortedEntries, stageSummary } from './model';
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
