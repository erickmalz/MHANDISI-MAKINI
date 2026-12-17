import { describe, expect, it } from 'vitest';
import { backupFileName, backupsToPrune, needsDailyBackup, parseBackup, planRestore, serializeBackup } from './backup';
import { addEntry, addStage, editProjectDetails } from './edits';
import { createProject } from './model';
import { serializeProject } from './projectFile';

const now = new Date(2026, 11, 17, 9, 0);

function two() {
  let a = createProject({ name: 'Masaki house' }, now);
  a = addStage(a, 'Foundation', undefined, now);
  a = addEntry(a, a.stages[0].id, { kind: 'in', amount: 1000, date: '2026-12-01', note: '' }, now);
  const b = createProject({ name: 'Mbezi villa' }, now);
  return [a, b];
}

describe('backup file', () => {
  it('round-trips every project', () => {
    const projects = two();
    expect(parseBackup(serializeBackup(projects, now)).projects).toEqual(projects);
  });

  it('points to the right place when given a single project file', () => {
    expect(() => parseBackup(serializeProject(two()[0], now))).toThrow(/single project file/);
    expect(() => parseBackup('nope')).toThrow(/isn't a Mhandisi Makini backup/);
  });

  it('names one file per day', () => {
    expect(backupFileName(now)).toBe('backup-2026-12-17.json');
    expect(needsDailyBackup(['backup-2026-12-16.json'], now)).toBe(true);
    expect(needsDailyBackup(['backup-2026-12-17.json'], now)).toBe(false);
  });

  it('keeps only the newest 7', () => {
    const names = Array.from({ length: 9 }, (_, i) => `backup-2026-12-${String(i + 10).padStart(2, '0')}.json`);
    expect(backupsToPrune([...names, 'other.json'])).toEqual(['backup-2026-12-11.json', 'backup-2026-12-10.json']);
    expect(backupsToPrune(names.slice(0, 3))).toEqual([]);
  });
});

describe('restore', () => {
  it('replaces matching projects, adds missing ones and keeps the rest', () => {
    const [a, b] = two();
    const c = createProject({ name: 'Kigamboni shop' }, now);
    const aChanged = editProjectDetails(a, { name: 'Masaki house (changed)' }, now);
    const plan = planRestore([aChanged, c], [a, b]);
    expect(plan).toMatchObject({ added: 1, replaced: 1, kept: 1 });
    expect(plan.projects.map((p) => p.name)).toEqual(['Masaki house', 'Kigamboni shop', 'Mbezi villa']);
  });
});
