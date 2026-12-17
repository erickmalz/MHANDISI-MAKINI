// Web preview storage, used only when the app runs in a browser for testing.

import type { Project } from './model';
import { validateProject } from './projectFile';

const PREFIX = 'mm.project.';

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const memory = new Map<string, string>();

export async function loadAllProjects(): Promise<{ projects: Project[]; unreadable: number }> {
  const s = store();
  const raw: string[] = [];
  if (s) {
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (key?.startsWith(PREFIX)) raw.push(s.getItem(key) ?? '');
    }
  } else {
    raw.push(...memory.values());
  }
  const projects: Project[] = [];
  let unreadable = 0;
  for (const text of raw) {
    try {
      projects.push(validateProject(JSON.parse(text)));
    } catch {
      unreadable += 1;
    }
  }
  return { projects, unreadable };
}

export async function saveProject(project: Project): Promise<void> {
  const text = JSON.stringify(project);
  const s = store();
  if (s) s.setItem(PREFIX + project.id, text);
  else memory.set(project.id, text);
}

export async function removeProject(id: string): Promise<void> {
  const s = store();
  if (s) s.removeItem(PREFIX + id);
  else memory.delete(id);
}
