// Import logic shared by the phone and web versions, once the file's text is read.

import { confirmDestructive } from '@/components/confirm';
import { formatDate } from './format';
import type { Project } from './model';
import { parseProjectFile, ProjectFileError } from './projectFile';

export type ExportResult = { status: 'shared' } | { status: 'error'; message: string };

export type ImportResult =
  | { status: 'imported'; project: Project }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export interface ImportDeps {
  getProject: (id: string) => Project | undefined;
  putProject: (p: Project) => Promise<boolean>;
}

export async function importProjectText(text: string, deps: ImportDeps): Promise<ImportResult> {
  let incoming: Project;
  try {
    incoming = parseProjectFile(text);
  } catch (e) {
    return { status: 'error', message: e instanceof ProjectFileError ? e.message : "Couldn't read that file." };
  }
  const existing = deps.getProject(incoming.id);
  if (existing) {
    const older = incoming.updatedAt < existing.updatedAt;
    const ok = await confirmDestructive(
      'Replace your copy?',
      `You already have "${existing.name}" (last changed ${formatDate(existing.updatedAt)}). ` +
        `The file was last changed ${formatDate(incoming.updatedAt)}` +
        (older ? ', which is older than your copy. ' : '. ') +
        'Replacing it will discard your copy.',
      'Replace',
    );
    if (!ok) return { status: 'cancelled' };
  }
  const saved = await deps.putProject(incoming);
  return saved
    ? { status: 'imported', project: incoming }
    : { status: 'error', message: 'Not saved on this phone. Try again.' };
}
