import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgreementCard } from '@/components/AgreementCard';
import { Card, EmptyState } from '@/components/ui';
import { formatTzs } from '@/lib/format';
import { subcontractorGroups } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, space, type } from '@/theme';

/** Every subcontractor on the project, with their agreements across stages. */
export default function SubcontractorsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getProject } = useProjects();
  const insets = useSafeAreaInsets();
  const project = getProject(id);

  if (!project) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: 'Subcontractors' }} />
        <EmptyState title="Project not found" body="It may have been deleted on this phone." />
      </View>
    );
  }

  const groups = subcontractorGroups(project);

  return (
    <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5], paddingBottom: insets.bottom + space[8] }}>
      <Stack.Screen options={{ title: 'Subcontractors' }} />
      <Text style={type.small}>{project.name}</Text>
      {groups.length === 0 ? (
        <Card>
          <EmptyState title="No agreements yet" body="Open a stage and add what you agreed with each subcontractor." />
        </Card>
      ) : (
        groups.map((g) => (
          <View key={g.name} style={{ gap: space[2] }}>
            <View style={styles.head}>
              <Text style={[type.h2, { flex: 1 }]} numberOfLines={1}>
                {g.name}
              </Text>
              <Text style={[type.label, g.total.owed > 0 ? null : { color: colors.success }]}>
                {g.total.owed > 0 ? `Owed ${formatTzs(g.total.owed)}` : 'Fully paid'}
              </Text>
            </View>
            {g.lines.length > 1 ? (
              <Text style={type.caption}>
                {g.lines.length} agreements · Agreed {formatTzs(g.total.agreed)} · Paid {formatTzs(g.total.paid)}
                {g.total.overpaid > 0 ? ` · Overpaid ${formatTzs(g.total.overpaid)}` : ''}
              </Text>
            ) : null}
            {g.lines.map((l) => (
              <AgreementCard
                key={l.agreement.id}
                title={l.stageName}
                subtitle={l.agreement.work}
                summary={l.summary}
                onPress={() =>
                  router.push({
                    pathname: '/project/[id]/stage/[stageId]/agreement/[agreementId]',
                    params: { id: project.id, stageId: l.stageId, agreementId: l.agreement.id },
                  })
                }
              />
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', gap: space[3] },
});
