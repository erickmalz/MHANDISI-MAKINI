import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { dailyBackupIfNeeded } from '@/lib/backupStore';
import { useProjects } from '@/lib/ProjectsContext';

/**
 * Makes one backup a day on the phone: the first time the app is opened, changed or put away that day.
 * Phones don't let a simple app wake itself at midnight, so this is the reliable way.
 */
export function DailyBackup() {
  const { loading, projects } = useProjects();
  const latest = useRef(projects);

  const run = () => {
    dailyBackupIfNeeded(latest.current).catch(() => {
      // A failed automatic backup is tried again next time; the Backup screen shows the last good one.
    });
  };

  useEffect(() => {
    latest.current = projects;
    if (!loading) run();
  }, [loading, projects]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' || state === 'background') run();
    });
    return () => sub.remove();
  }, []);

  return null;
}
