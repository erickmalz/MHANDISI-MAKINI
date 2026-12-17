import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Minus, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmDestructive } from '@/components/confirm';
import { SummaryPanel } from '@/components/SummaryPanel';
import { Banner, Button, Card, EmptyState, IconButton } from '@/components/ui';
import { deleteStage } from '@/lib/edits';
import { formatDate, formatTzs } from '@/lib/format';
import { sortedEntries, stageSummary } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, radius, space, type } from '@/theme';

export default function StageScreen() {
  const { id, stageId } = useLocalSearchParams<{ id: string; stageId: string }>();
  const { getProject, updateProject, saveError, clearSaveError } = useProjects();
  const insets = useSafeAreaInsets();
  const project = getProject(id);
  const stage = project?.stages.find((s) => s.id === stageId);

  if (!project || !stage) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: 'Stage' }} />
        <EmptyState title="Stage not found" body="It may have been deleted on this phone." />
      </View>
    );
  }

  const openEntry = (params: { kind?: 'in' | 'out'; entryId?: string }) =>
    router.push({ pathname: '/project/[id]/stage/[stageId]/entry', params: { id, stageId, ...params } });

  async function onDeleteStage() {
    if (!stage) return;
    const ok = await confirmDestructive(
      `Delete ${stage.name}?`,
      `This removes the stage and its ${stage.entries.length} money record${stage.entries.length === 1 ? '' : 's'}. It cannot be undone.`,
      'Delete stage',
    );
    if (ok && (await updateProject(id, (p) => deleteStage(p, stage.id)))) router.back();
  }

  const entries = sortedEntries(stage.entries);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: stage.name,
          headerRight: () => (
            <IconButton
              icon={Pencil}
              color={colors.white}
              label="Edit stage"
              onPress={() => router.push({ pathname: '/project/[id]/stage-form', params: { id, stageId } })}
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + 170 }}>
        {saveError ? <Banner text={saveError} onClose={clearSaveError} /> : null}
        <Text style={type.small}>{project.name}</Text>
        <SummaryPanel summary={stageSummary(stage)} budget={stage.budget} />

        <View style={styles.sectionHead}>
          <Text style={type.h2}>Money in and out</Text>
          <Text style={type.caption}>{entries.length} total</Text>
        </View>

        {entries.length === 0 ? (
          <Card>
            <EmptyState
              title="No money recorded yet"
              body="Record money received from the client, and money spent on this stage."
            />
          </Card>
        ) : (
          <Card style={{ padding: 0 }}>
            {entries.map((e, i) => {
              const isIn = e.kind === 'in';
              return (
                <Card
                  key={e.id}
                  accessibilityLabel={`${isIn ? 'Money in' : 'Money out'}, ${formatTzs(e.amount)}, ${formatDate(e.date)}. Edit`}
                  onPress={() => openEntry({ entryId: e.id })}
                  style={[styles.entry, i > 0 && styles.entryBorder]}
                >
                  <View style={[styles.entryIcon, { backgroundColor: isIn ? colors.successBg : colors.canvas }]}>
                    {isIn ? <ArrowDownLeft size={20} color={colors.success} /> : <ArrowUpRight size={20} color={colors.text} />}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={type.label} numberOfLines={2}>
                      {e.note || (isIn ? 'Money in' : 'Money out')}
                    </Text>
                    <Text style={type.caption}>
                      {e.note ? `${isIn ? 'Money in' : 'Money out'} · ` : ''}{formatDate(e.date)}
                    </Text>
                  </View>
                  <Text style={[type.label, { color: isIn ? colors.success : colors.text }]}>
                    {isIn ? '+' : '−'}
                    {formatTzs(e.amount).replace('TZS ', '')}
                  </Text>
                </Card>
              );
            })}
          </Card>
        )}

        <View style={{ marginTop: space[4] }}>
          <Button label="Delete stage" variant="tertiary" icon={Trash2} onPress={onDeleteStage} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        <Button label="Record money spent" icon={Minus} block onPress={() => openEntry({ kind: 'out' })} />
        <Button label="Record money received" variant="secondary" icon={Plus} block onPress={() => openEntry({ kind: 'in' })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space[2] },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    minHeight: 64,
  },
  entryBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  entryIcon: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space[4],
    paddingTop: space[3],
    gap: space[2],
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
