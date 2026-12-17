// Web preview version of backups, kept in the browser. Only for testing the app in a browser.

import * as DocumentPicker from 'expo-document-picker';
import { backupDate, backupFileName, backupsToPrune, needsDailyBackup, serializeBackup } from './backup';
import type { Project } from './model';
import type { BackupInfo } from './backupStore';

const PREFIX = 'mm.backup.';
const mem = new Map<string, string>();

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
function keys(): string[] {
  const s = store();
  if (!s) return [...mem.keys()];
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
  }
  return out;
}
const get = (n: string) => store()?.getItem(PREFIX + n) ?? mem.get(n) ?? null;
const put = (n: string, t: string) => (store() ? store()!.setItem(PREFIX + n, t) : mem.set(n, t));
const del = (n: string) => (store() ? store()!.removeItem(PREFIX + n) : mem.delete(n));

export async function listBackups(): Promise<BackupInfo[]> {
  return keys()
    .filter((n) => backupDate(n))
    .map((n) => ({ name: n, date: backupDate(n) as string, size: (get(n) ?? '').length }))
    .sort((a, b) => (a.name < b.name ? 1 : -1));
}

export async function writeBackup(projects: Project[], now = new Date()): Promise<BackupInfo> {
  const name = backupFileName(now);
  const text = serializeBackup(projects, now);
  put(name, text);
  for (const old of backupsToPrune(keys())) del(old);
  return { name, date: backupDate(name) as string, size: text.length };
}

export async function dailyBackupIfNeeded(projects: Project[], now = new Date()): Promise<boolean> {
  if (projects.length === 0 || !needsDailyBackup(keys(), now)) return false;
  await writeBackup(projects, now);
  return true;
}

export async function readBackup(name: string): Promise<string> {
  const t = get(name);
  if (t === null) throw new Error('Backup not found.');
  return t;
}

export async function shareBackup(name: string): Promise<void> {
  const blob = new Blob([await readBackup(name)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export async function pickBackupFile(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ multiple: false });
  if (picked.canceled || !picked.assets?.[0]) return null;
  const a = picked.assets[0];
  return a.file ? a.file.text() : (await fetch(a.uri)).text();
}
