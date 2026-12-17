// Backups: every project in one file. Kept free of Expo imports so it can be tested in Node.

import type { Project } from './model';
import { todayIso } from './model';
import { ProjectFileError, validateProject } from './projectFile';

export const BACKUP_FORMAT = 'mhandisi-makini/backup';
/** 2 added subcontractor agreements; version 1 backups still restore. */
export const BACKUP_VERSION = 2;
/** How many daily backups to keep on the phone. */
export const KEEP_BACKUPS = 7;

export function serializeBackup(projects: Project[], now = new Date()): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: now.toISOString(),
    projects,
  });
}

export interface ParsedBackup {
  createdAt: string;
  projects: Project[];
}

export function parseBackup(text: string): ParsedBackup {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new ProjectFileError("This isn't a Mhandisi Makini backup file.");
  }
  if (typeof doc !== 'object' || doc === null) throw new ProjectFileError("This isn't a Mhandisi Makini backup file.");
  const d = doc as Record<string, unknown>;
  if (d.format !== BACKUP_FORMAT) {
    throw new ProjectFileError(
      d.format === 'mhandisi-makini/project'
        ? 'This is a single project file. Use "Import a project file" on the Projects screen instead.'
        : "This isn't a Mhandisi Makini backup file.",
    );
  }
  if (typeof d.version !== 'number' || d.version > BACKUP_VERSION)
    throw new ProjectFileError('This backup was made by a newer version of the app. Update the app and try again.');
  if (!Array.isArray(d.projects)) throw new ProjectFileError('This backup is damaged.');
  return {
    createdAt: typeof d.createdAt === 'string' ? d.createdAt : '',
    projects: d.projects.map(validateProject),
  };
}

/** "backup-2026-12-17.json" — one per day, so today's is overwritten by later backups the same day. */
export function backupFileName(now = new Date()): string {
  return `backup-${todayIso(now)}.json`;
}

export function backupDate(name: string): string | null {
  const m = /^backup-(\d{4}-\d{2}-\d{2})\.json$/.exec(name);
  return m ? m[1] : null;
}

/** Backup file names to delete so only the newest `keep` remain. */
export function backupsToPrune(names: string[], keep = KEEP_BACKUPS): string[] {
  const dated = names.filter((n) => backupDate(n)).sort().reverse();
  return dated.slice(keep);
}

export function needsDailyBackup(names: string[], now = new Date()): boolean {
  return !names.includes(backupFileName(now));
}

export interface RestorePlan {
  projects: Project[];
  added: number;
  replaced: number;
  kept: number;
}

/**
 * Restoring puts every project from the backup back as it was in the backup.
 * Projects that are on the phone but not in the backup are kept, never deleted.
 */
export function planRestore(current: Project[], backup: Project[]): RestorePlan {
  const fromBackup = new Map(backup.map((p) => [p.id, p]));
  let replaced = 0;
  const projects: Project[] = [];
  for (const p of current) {
    const b = fromBackup.get(p.id);
    if (b) {
      replaced += 1;
      projects.push(b);
      fromBackup.delete(p.id);
    } else {
      projects.push(p);
    }
  }
  const added = fromBackup.size;
  projects.push(...fromBackup.values());
  return { projects, added, replaced, kept: current.length - replaced };
}
