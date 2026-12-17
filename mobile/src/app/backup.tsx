import { useFocusEffect } from 'expo-router';
import { FolderOpen, RotateCcw, Save, Share2 } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { confirmDestructive, notify } from '@/components/confirm';
import { Banner, Button, Card } from '@/components/ui';
import { parseBackup, planRestore } from '@/lib/backup';
import { listBackups, pickBackupFile, readBackup, shareBackup, writeBackup, type BackupInfo } from '@/lib/backupStore';
import { formatDate } from '@/lib/format';
import { ProjectFileError } from '@/lib/projectFile';
import { useProjects } from '@/lib/ProjectsContext';
import { space, type } from '@/theme';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function BackupScreen() {
  const { projects, putMany } = useProjects();
  const [backups, setBackups] = useState<BackupInfo[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const refresh = useCallback(() => {
    listBackups()
      .then(setBackups)
      .catch(() => setBackups([]));
  }, []);
  useFocusEffect(refresh);

  async function onBackupNow() {
    setBusy('now');
    setMessage(null);
    try {
      await writeBackup(projects);
      setMessage({ tone: 'success', text: `Backup saved on this phone: ${plural(projects.length, 'project')}.` });
      refresh();
    } catch {
      setMessage({ tone: 'error', text: 'Backup not saved. Check free space on this phone and try again.' });
    } finally {
      setBusy(null);
    }
  }

  async function onShare(name: string) {
    setBusy('share:' + name);
    try {
      await shareBackup(name);
    } catch {
      notify('Backup not shared', 'Try again.');
    } finally {
      setBusy(null);
    }
  }

  async function restoreFromText(text: string, label: string) {
    let parsed;
    try {
      parsed = parseBackup(text);
    } catch (e) {
      notify('Backup not restored', e instanceof ProjectFileError ? e.message : "Couldn't read that backup.");
      return;
    }
    const plan = planRestore(projects, parsed.projects);
    const parts = [
      plan.replaced
        ? `${plural(plan.replaced, 'project')} on this phone will go back to how ${plan.replaced === 1 ? 'it was' : 'they were'} in the backup`
        : '',
      plan.added ? `${plural(plan.added, 'project')} will be added` : '',
      plan.kept ? `${plural(plan.kept, 'project')} not in the backup will be kept as ${plan.kept === 1 ? 'it is' : 'they are'}` : '',
    ].filter(Boolean);
    const ok = await confirmDestructive(
      `Restore ${label}?`,
      (parts.length ? parts.join('. ') + '.' : 'This backup has no projects.') +
        (plan.replaced ? ' Changes made to them since the backup will be lost.' : ''),
      'Restore',
    );
    if (!ok) return;
    const saved = await putMany(parsed.projects);
    setMessage(
      saved
        ? { tone: 'success', text: `Restored: ${plural(parsed.projects.length, 'project')} saved on this phone.` }
        : { tone: 'error', text: 'Restore not finished. Some projects were not saved. Try again.' },
    );
  }

  async function onRestore(b: BackupInfo) {
    setBusy('restore:' + b.name);
    try {
      await restoreFromText(await readBackup(b.name), `the backup from ${formatDate(b.date)}`);
    } catch {
      notify('Backup not restored', "Couldn't open that backup. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function onRestoreFile() {
    setBusy('file');
    try {
      const text = await pickBackupFile();
      if (text !== null) await restoreFromText(text, 'this backup file');
    } catch {
      notify('Backup not restored', "Couldn't open that file. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
      {message ? <Banner tone={message.tone} text={message.text} onClose={() => setMessage(null)} /> : null}

      <View style={{ gap: space[2] }}>
        <Text style={type.h1}>Backup</Text>
        <Text style={type.body}>
          The app saves a backup of all your projects on this phone once a day, the first time you use it that day.
          It keeps the last 7 days. Changes you make later that day go into the next day&apos;s backup, so tap Back up now
          after a big change.
        </Text>
        <Text style={type.small}>
          A backup on the phone is lost if the phone is lost or the app is removed. To keep a copy somewhere safe, share
          a backup to Google Drive, email or WhatsApp.
        </Text>
      </View>

      <Button label="Back up now" icon={Save} block loading={busy === 'now'} onPress={onBackupNow} />

      <Text style={[type.h2, { marginTop: space[2] }]}>Backups on this phone</Text>
      {backups === null ? null : backups.length === 0 ? (
        <Card>
          <Text style={type.small}>No backups yet. Tap Back up now to make the first one.</Text>
        </Card>
      ) : (
        backups.map((b, i) => (
          <Card key={b.name}>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.title}>{formatDate(b.date)}</Text>
                <Text style={type.caption}>
                  {i === 0 ? 'Latest · ' : ''}
                  {(b.size / 1024).toFixed(1)} KB
                </Text>
              </View>
            </View>
            <View style={styles.actions}>
              <Button
                label="Save to Drive or share"
                variant="secondary"
                icon={Share2}
                loading={busy === 'share:' + b.name}
                onPress={() => onShare(b.name)}
              />
              <Button
                label="Restore"
                variant="tertiary"
                icon={RotateCcw}
                loading={busy === 'restore:' + b.name}
                onPress={() => onRestore(b)}
              />
            </View>
          </Card>
        ))
      )}

      <Text style={[type.h2, { marginTop: space[2] }]}>Restore from a file</Text>
      <Text style={type.small}>
        Use this on a new phone, or to bring back a backup you saved to Google Drive. Pick the backup file and the app
        shows what will change before anything is replaced.
      </Text>
      <Button label="Choose a backup file" variant="secondary" icon={FolderOpen} block loading={busy === 'file'} onPress={onRestoreFile} />
      <View style={{ height: space[8] }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[3] },
});
