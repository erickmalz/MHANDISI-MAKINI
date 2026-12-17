import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Project } from './model';
import { loadAllProjects, removeProject, saveProject } from './storage';

interface ProjectsState {
  loading: boolean;
  projects: Project[];
  /** Number of files on the phone that couldn't be read. */
  unreadable: number;
  /** Error from the last save, if it failed. */
  saveError: string | null;
  clearSaveError: () => void;
  getProject: (id: string) => Project | undefined;
  /** Adds or replaces a project and saves it to the phone. Resolves false if saving failed. */
  putProject: (project: Project) => Promise<boolean>;
  /** Applies an edit to a project and saves it. */
  updateProject: (id: string, edit: (p: Project) => Project) => Promise<boolean>;
  deleteProject: (id: string) => Promise<boolean>;
  /** Saves several projects at once (used by restore). Resolves false if any failed. */
  putMany: (projects: Project[]) => Promise<boolean>;
}

const Ctx = createContext<ProjectsState | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [unreadable, setUnreadable] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const ref = useRef<Project[]>([]);

  const commit = (next: Project[]) => {
    ref.current = next;
    setProjects(next);
  };

  useEffect(() => {
    let alive = true;
    loadAllProjects()
      .then((res) => {
        if (!alive) return;
        commit(res.projects);
        setUnreadable(res.unreadable);
      })
      .catch(() => alive && setSaveError("Couldn't open your projects. Restart the app and try again."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const putProject = useCallback(async (project: Project) => {
    const prev = ref.current;
    const exists = prev.some((p) => p.id === project.id);
    commit(exists ? prev.map((p) => (p.id === project.id ? project : p)) : [...prev, project]);
    try {
      await saveProject(project);
      return true;
    } catch {
      commit(prev);
      setSaveError('Not saved on this phone. Check free space and try again.');
      return false;
    }
  }, []);

  const updateProject = useCallback(
    async (id: string, edit: (p: Project) => Project) => {
      const current = ref.current.find((p) => p.id === id);
      if (!current) return false;
      return putProject(edit(current));
    },
    [putProject],
  );

  const deleteProject = useCallback(async (id: string) => {
    const prev = ref.current;
    commit(prev.filter((p) => p.id !== id));
    try {
      await removeProject(id);
      return true;
    } catch {
      commit(prev);
      setSaveError('Project not deleted. Try again.');
      return false;
    }
  }, []);

  const putMany = useCallback(async (list: Project[]) => {
    const prev = ref.current;
    const byId = new Map(prev.map((p) => [p.id, p]));
    for (const p of list) byId.set(p.id, p);
    commit([...byId.values()]);
    let ok = true;
    for (const p of list) {
      try {
        await saveProject(p);
      } catch {
        ok = false;
      }
    }
    if (!ok) setSaveError('Some projects were not saved on this phone. Check free space and try again.');
    return ok;
  }, []);

  const value = useMemo<ProjectsState>(
    () => ({
      loading,
      projects,
      unreadable,
      saveError,
      clearSaveError: () => setSaveError(null),
      getProject: (id) => projects.find((p) => p.id === id),
      putProject,
      updateProject,
      deleteProject,
      putMany,
    }),
    [loading, projects, unreadable, saveError, putProject, updateProject, deleteProject, putMany],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProjects(): ProjectsState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProjects must be used inside ProjectsProvider');
  return v;
}
