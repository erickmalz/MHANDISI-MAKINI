import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowDown, ArrowUp, ChevronRight, HardHat, Pencil, Plus, Share2, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmDestructive, notify } from '@/components/confirm';
import { SummaryLine, SummaryPanel } from '@/components/SummaryPanel';
import { Banner, Button, Card, EmptyState, IconButton } from '@/components/ui';
import { moveStage } from '@/lib/edits';
import { formatTzs } from '@/lib/format';
import { projectCommitments, projectSummary, stageCommitments, stageSummary } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { exportProject } from '@/lib/share';
import { colors, space, type } from '@/theme';

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getProject, updateProject, deleteProject, saveError, clearSaveError } = useProjects();
  const insets = useSafeAreaInsets();
  const project = getProject(id);
  const [sharing, setSharing] = useState(false);

  if (!project) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: 'Project' }} />
        <EmptyState title="Project not found" body="It may have been deleted on this phone." />
      </View>
    );
  }

  const summary = projectSummary(project);
  const commitments = projectCommitments(project);

  async function onShare() {
    if (!project) return;
    setSharing(true);
    const res = await exportProject(project);
    setSharing(false);
    if (res.status === 'error') notify('Project not shared', res.message);
  }

  async function onDelete() {
    if (!project) return;
    const ok = await confirmDestructive(
      `Delete ${project.name}?`,
      'This removes the project and all its money records from this phone. It cannot be undone. Share the project file first if you may need it.',
      'Delete project',
    );
    if (ok && (await deleteProject(project.id))) router.back();
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: project.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon={Pencil}
                color={colors.white}
                label="Edit project details"
                onPress={() => router.push({ pathname: '/project-form', params: { id: project.id } })}
              />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + 110 }}>
        {saveError ? <Banner text={saveError} onClose={clearSaveError} /> : null}
        {project.client || project.location ? (
          <Text style={type.small}>{[project.client, project.location].filter(Boolean).join(' · ')}</Text>
        ) : null}
        <SummaryPanel summary={summary} commitments={commitments} />
        {commitments.agreed > 0 ? (
          <Card
            accessibilityLabel="Open subcontractors"
            onPress={() => router.push({ pathname: '/project/[id]/subcontractors', params: { id: project.id } })}
            style={styles.linkCard}
          >
            <HardHat size={22} color={colors.text} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.label}>Subcontractors</Text>
              <Text style={type.caption}>
                Agreed {formatTzs(commitments.agreed)} · Paid {formatTzs(commitments.paid)}
              </Text>
            </View>
            <ChevronRight size={22} color={colors.textMuted} />
          </Card>
        ) : null}

        <View style={styles.sectionHead}>
          <Text style={type.h2}>Stages</Text>
          <Text style={type.caption}>{project.stages.length} total</Text>
        </View>

        {project.stages.length === 0 ? (
          <Card>
            <EmptyState
              title="No stages yet"
              body="Add stages like Foundation, Walls or Roofing, then record money in and out for each one."
            />
          </Card>
        ) : (
          project.stages.map((stage, i) => {
            const s = stageSummary(stage);
            return (
              <Card
                key={stage.id}
                accessibilityLabel={`Open stage ${stage.name}`}
                onPress={() =>
                  router.push({ pathname: '/project/[id]/stage/[stageId]', params: { id: project.id, stageId: stage.id } })
                }
              >
                <View style={styles.stageTop}>
                  <Text style={[type.caption, styles.stageNo]}>{i + 1}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={type.title}>{stage.name}</Text>
                    <Text style={type.caption}>
                      {stage.entries.length} record{stage.entries.length === 1 ? '' : 's'}
                      {stage.budget !== undefined ? ` · Budget ${formatTzs(stage.budget)}` : ''}
                      {stage.agreements.length > 0 ? ` · Owed ${formatTzs(stageCommitments(stage).owed)}` : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    {i > 0 ? (
                      <IconButton icon={ArrowUp} label={`Move ${stage.name} up`} onPress={() => updateProject(project.id, (p) => moveStage(p, stage.id, -1))} />
                    ) : null}
                    {i < project.stages.length - 1 ? (
                      <IconButton icon={ArrowDown} label={`Move ${stage.name} down`} onPress={() => updateProject(project.id, (p) => moveStage(p, stage.id, 1))} />
                    ) : null}
                  </View>
                  <ChevronRight size={22} color={colors.textMuted} />
                </View>
                <View style={{ marginTop: space[3] }}>
                  <SummaryLine summary={s} />
                </View>
              </Card>
            );
          })
        )}

        <View style={styles.secondaryActions}>
          <Button label="Share project file" variant="secondary" icon={Share2} loading={sharing} onPress={onShare} />
          <Button label="Delete project" variant="tertiary" icon={Trash2} onPress={onDelete} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        <Button
          label="Add a stage"
          icon={Plus}
          block
          onPress={() => router.push({ pathname: '/project/[id]/stage-form', params: { id: project.id } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space[2] },
  stageTop: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  stageNo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.canvas,
    textAlign: 'center',
    lineHeight: 28,
    color: colors.text,
    overflow: 'hidden',
  },
  secondaryActions: { gap: space[2], marginTop: space[4] },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space[4],
    paddingTop: space[3],
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
