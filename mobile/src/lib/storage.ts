// Phone storage: each project is one JSON file in the app's own documents folder.
// The web preview uses storage.web.ts instead.

import { Directory, File, Paths } from 'expo-file-system';
import type { Project } from './model';
import { validateProject } from './projectFile';

const dir = () => new Directory(Paths.document, 'projects');

function ensureDir(): Directory {
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

const fileFor = (id: string) => new File(ensureDir(), `${id}.json`);

export async function loadAllProjects(): Promise<{ projects: Project[]; unreadable: number }> {
  const projects: Project[] = [];
  let unreadable = 0;
  for (const item of ensureDir().list()) {
    if (!(item instanceof File) || !item.name.endsWith('.json')) continue;
    try {
      projects.push(validateProject(JSON.parse(await item.text())));
    } catch {
      unreadable += 1;
    }
  }
  return { projects, unreadable };
}

export async function saveProject(project: Project): Promise<void> {
  // Write to a temporary file first, then swap it in, so a crash never leaves half a file.
  const d = ensureDir();
  const tmp = new File(d, `${project.id}.json.tmp`);
  if (tmp.exists) tmp.delete();
  tmp.create();
  await tmp.write(JSON.stringify(project));
  tmp.move(fileFor(project.id), { overwrite: true });
}

export async function removeProject(id: string): Promise<void> {
  const f = fileFor(id);
  if (f.exists) f.delete();
}
