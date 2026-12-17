// Backup files on the phone, in the app's own documents folder.
// The web preview uses backupStore.web.ts instead.

import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { backupDate, backupFileName, backupsToPrune, needsDailyBackup, serializeBackup } from './backup';
import type { Project } from './model';

export interface BackupInfo {
  name: string;
  date: string;
  size: number;
}

function dir(): Directory {
  const d = new Directory(Paths.document, 'backups');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

function names(): string[] {
  return dir()
    .list()
    .filter((i): i is File => i instanceof File)
    .map((f) => f.name);
}

export async function listBackups(): Promise<BackupInfo[]> {
  return dir()
    .list()
    .filter((i): i is File => i instanceof File && backupDate(i.name) !== null)
    .map((f) => ({ name: f.name, date: backupDate(f.name) as string, size: f.size ?? 0 }))
    .sort((a, b) => (a.name < b.name ? 1 : -1));
}

/** Writes today's backup (replacing an earlier one from today) and keeps only the newest few. */
export async function writeBackup(projects: Project[], now = new Date()): Promise<BackupInfo> {
  const d = dir();
  const name = backupFileName(now);
  const tmp = new File(d, `${name}.tmp`);
  if (tmp.exists) tmp.delete();
  tmp.create();
  await tmp.write(serializeBackup(projects, now));
  const file = new File(d, name);
  tmp.move(file, { overwrite: true });
  for (const old of backupsToPrune(names())) {
    const f = new File(d, old);
    if (f.exists) f.delete();
  }
  return { name, date: backupDate(name) as string, size: new File(d, name).size ?? 0 };
}

/** Makes today's backup only if there isn't one yet. Returns true if it wrote one. */
export async function dailyBackupIfNeeded(projects: Project[], now = new Date()): Promise<boolean> {
  if (projects.length === 0 || !needsDailyBackup(names(), now)) return false;
  await writeBackup(projects, now);
  return true;
}

export async function readBackup(name: string): Promise<string> {
  return new File(dir(), name).text();
}

/** Opens the share sheet so the backup can be saved to Google Drive, email or WhatsApp. */
export async function shareBackup(name: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing isn't available on this phone.");
  await Sharing.shareAsync(new File(dir(), name).uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Save backup',
  });
}

/** Lets the person pick a backup file from anywhere (Google Drive, Downloads). Null if cancelled. */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
  if (picked.canceled || !picked.assets?.[0]) return null;
  return new File(picked.assets[0].uri).text();
}
