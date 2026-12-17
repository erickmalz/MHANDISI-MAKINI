import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgreementCard } from '@/components/AgreementCard';
import { confirmDestructive } from '@/components/confirm';
import { Banner, Button, Card, EmptyState, IconButton } from '@/components/ui';
import { deleteAgreement } from '@/lib/edits';
import { formatDate, formatTzs } from '@/lib/format';
import { agreementPayments, agreementSummary, sortedEntries } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, radius, space, type } from '@/theme';

/** One subcontractor agreement: what was agreed, extras, payments and the balance. */
export default function AgreementScreen() {
  const { id, stageId, agreementId } = useLocalSearchParams<{ id: string; stageId: string; agreementId: string }>();
  const { getProject, updateProject, saveError, clearSaveError } = useProjects();
  const insets = useSafeAreaInsets();
  const stage = getProject(id)?.stages.find((s) => s.id === stageId);
  const agreement = stage?.agreements.find((a) => a.id === agreementId);

  if (!stage || !agreement) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ title: 'Agreement' }} />
        <EmptyState title="Agreement not found" body="It may have been deleted on this phone." />
      </View>
    );
  }

  const summary = agreementSummary(stage, agreement);
  const payments = sortedEntries(agreementPayments(stage, agreement.id));
  const extras = [...agreement.extras].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const recordPayment = () =>
    router.push({
      pathname: '/project/[id]/stage/[stageId]/entry',
      params: { id, stageId, kind: 'out', agreementId: agreement.id },
    });
  const openPayment = (entryId: string) =>
    router.push({ pathname: '/project/[id]/stage/[stageId]/entry', params: { id, stageId, entryId } });
  const openExtra = (extraId?: string) =>
    router.push({
      pathname: '/project/[id]/stage/[stageId]/extra',
      params: { id, stageId, agreementId: agreement.id, ...(extraId ? { extraId } : {}) },
    });

  async function onDelete() {
    if (!agreement) return;
    const n = payments.length;
    const ok = await confirmDestructive(
      `Delete the agreement with ${agreement.subcontractor}?`,
      n > 0
        ? `Its ${n} payment${n === 1 ? '' : 's'} stay as money spent on this stage, just no longer linked to an agreement.`
        : 'It cannot be undone.',
      'Delete agreement',
    );
    if (ok && (await updateProject(id, (p) => deleteAgreement(p, stageId, agreement.id)))) router.back();
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: agreement.subcontractor,
          headerRight: () => (
            <IconButton
              icon={Pencil}
              color={colors.white}
              label="Edit agreement"
              onPress={() =>
                router.push({ pathname: '/project/[id]/stage/[stageId]/agreement-form', params: { id, stageId, agreementId } })
              }
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + 110 }}>
        {saveError ? <Banner text={saveError} onClose={clearSaveError} /> : null}
        <Text style={type.small}>Stage: {stage.name}</Text>
        <AgreementCard title={agreement.work || agreement.subcontractor} subtitle={`Agreed ${formatDate(agreement.date)}`} summary={summary} />
        {summary.balance < 0 ? (
          <Banner text={`Paid ${formatTzs(-summary.balance)} more than agreed. Add the extra work, or check the payments.`} />
        ) : null}
        {agreement.phone || agreement.note ? (
          <Card style={{ gap: space[2] }}>
            {agreement.phone ? (
              <Text
                style={[type.label, { color: colors.info }]}
                accessibilityRole="link"
                onPress={() => Linking.openURL(`tel:${agreement.phone?.replace(/\s+/g, '')}`)}
              >
                Call {agreement.phone}
              </Text>
            ) : null}
            {agreement.note ? <Text style={type.body}>{agreement.note}</Text> : null}
          </Card>
        ) : null}

        <View style={styles.sectionHead}>
          <Text style={type.h2}>Price</Text>
          <Text style={type.caption}>{formatTzs(summary.agreed)} total</Text>
        </View>
        <Card style={{ padding: 0 }}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.label}>Original price</Text>
              <Text style={type.caption}>{formatDate(agreement.date)}</Text>
            </View>
            <Text style={type.label}>{formatTzs(agreement.amount).replace('TZS ', '')}</Text>
          </View>
          {extras.map((x) => (
            <Card
              key={x.id}
              onPress={() => openExtra(x.id)}
              accessibilityLabel={`Extra work, ${x.note}, ${formatTzs(x.amount)}. Edit`}
              style={[styles.row, styles.rowBorder]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.label} numberOfLines={2}>
                  {x.note}
                </Text>
                <Text style={type.caption}>Extra · {formatDate(x.date)}</Text>
              </View>
              <Text style={type.label}>+{formatTzs(x.amount).replace('TZS ', '')}</Text>
            </Card>
          ))}
        </Card>
        <Button label="Add extra work" variant="secondary" icon={Plus} onPress={() => openExtra()} />

        <View style={styles.sectionHead}>
          <Text style={type.h2}>Payments</Text>
          <Text style={type.caption}>{formatTzs(summary.paid)} paid</Text>
        </View>
        {payments.length === 0 ? (
          <Card>
            <EmptyState title="No payments yet" body="Payments you record here also count as money spent on the stage." />
          </Card>
        ) : (
          <Card style={{ padding: 0 }}>
            {payments.map((e, i) => (
              <Card
                key={e.id}
                onPress={() => openPayment(e.id)}
                accessibilityLabel={`Payment ${formatTzs(e.amount)}, ${formatDate(e.date)}. Edit`}
                style={[styles.row, i > 0 && styles.rowBorder]}
              >
                <View style={styles.icon}>
                  <ArrowUpRight size={20} color={colors.text} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.label} numberOfLines={2}>
                    {e.note || 'Payment'}
                  </Text>
                  <Text style={type.caption}>{formatDate(e.date)}</Text>
                </View>
                <Text style={type.label}>−{formatTzs(e.amount).replace('TZS ', '')}</Text>
              </Card>
            ))}
          </Card>
        )}

        <View style={{ marginTop: space[4] }}>
          <Button label="Delete agreement" variant="tertiary" icon={Trash2} onPress={onDelete} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space[4] }]}>
        <Button label="Record payment" icon={Plus} block onPress={recordPayment} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
    minHeight: 60,
    padding: space[4],
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  icon: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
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
