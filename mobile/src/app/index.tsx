import { router, Stack } from 'expo-router';
import { ChevronRight, DatabaseBackup, FileDown, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { notify } from '@/components/confirm';
import { SummaryLine } from '@/components/SummaryPanel';
import { Banner, Button, Card, EmptyState, IconButton } from '@/components/ui';
import { formatDate, formatTzs } from '@/lib/format';
import { importProjectFromFile } from '@/lib/share';
import { projectSummary } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, space, type } from '@/theme';

export default function ProjectsScreen() {
  const { loading, projects, unreadable, saveError, clearSaveError, putProject, getProject } = useProjects();
  const insets = useSafeAreaInsets();
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...projects].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    [projects],
  );
  const total = useMemo(
    () => projects.reduce((acc, p) => acc + projectSummary(p).left, 0),
    [projects],
  );

  async function onImport() {
    setImporting(true);
    setMessage(null);
    try {
      const result = await importProjectFromFile({ getProject, putProject });
      if (result.status === 'imported') {
        setMessage(`${result.project.name} imported and saved on this phone.`);
        router.push({ pathname: '/project/[id]', params: { id: result.project.id } });
      } else if (result.status === 'error') {
        notify('Project not imported', result.message);
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <Image
              source={require('../../assets/brand/mhandisi-makini-horizontal-dark.png')}
              style={{ width: 150, height: 56 }}
              resizeMode="contain"
              accessibilityLabel="Mhandisi Makini"
            />
          ),
          headerRight: () => (
            <IconButton icon={DatabaseBackup} color={colors.white} label="Backup" onPress={() => router.push('/backup')} />
          ),
        }}
      />
      <FlatList
        data={sorted}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: space[4], gap: space[3], paddingBottom: insets.bottom + 120 }}
        ListHeaderComponent={
          <View style={{ gap: space[3], marginBottom: space[1] }}>
            {saveError ? <Banner text={saveError} onClose={clearSaveError} /> : null}
            {unreadable > 0 ? (
              <Banner text={`${unreadable} project file${unreadable === 1 ? '' : 's'} on this phone couldn't be opened.`} />
            ) : null}
            {message ? <Banner tone="success" text={message} onClose={() => setMessage(null)} /> : null}
            <View style={styles.titleRow}>
              <Text style={type.h1}>Your projects</Text>
              {projects.length > 0 ? (
                <Text style={type.small}>
                  Left across all projects: <Text style={styles.strong}>{formatTzs(total)}</Text>
                </Text>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              title="No projects yet"
              body="Add your first project, or import a project file someone sent you."
            />
          )
        }
        renderItem={({ item }) => (
          <Card
            accessibilityLabel={`Open ${item.name}`}
            onPress={() => router.push({ pathname: '/project/[id]', params: { id: item.id } })}
          >
            <View style={styles.cardTop}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.title}>{item.name}</Text>
                <Text style={type.caption}>
                  {[item.client, item.location, `${item.stages.length} stage${item.stages.length === 1 ? '' : 's'}`]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              <ChevronRight size={22} color={colors.textMuted} />
            </View>
            <View style={{ marginTop: space[3], gap: space[1] }}>
              <SummaryLine summary={projectSummary(item)} />
              <Text style={type.caption}>Updated {formatDate(item.updatedAt)}</Text>
            </View>
          </Card>
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        <Button label="Add a project" icon={Plus} block onPress={() => router.push('/project-form')} />
        <Button label="Import a project file" variant="tertiary" icon={FileDown} loading={importing} block onPress={onImport} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { gap: space[1] },
  strong: { fontFamily: 'Inter_600SemiBold', color: colors.text },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space[4],
    paddingTop: space[3],
    gap: space[1],
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
