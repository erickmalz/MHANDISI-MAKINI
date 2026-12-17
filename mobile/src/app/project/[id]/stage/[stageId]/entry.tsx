import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { confirmDestructive } from '@/components/confirm';
import { Button, TextField } from '@/components/ui';
import { addEntry, deleteEntry, editEntry } from '@/lib/edits';
import { formatDate, formatTzs, isValidIsoDate, parseAmount } from '@/lib/format';
import { agreementSummary, todayIso, type EntryKind } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, radius, space, touchTarget, type } from '@/theme';

/** Record money in or out, or edit a record when opened with ?entryId=. */
export default function EntryScreen() {
  const params = useLocalSearchParams<{
    id: string;
    stageId: string;
    kind?: EntryKind;
    entryId?: string;
    agreementId?: string;
  }>();
  const { getProject, updateProject } = useProjects();
  const stage = getProject(params.id)?.stages.find((s) => s.id === params.stageId);
  const existing = params.entryId ? stage?.entries.find((e) => e.id === params.entryId) : undefined;

  const [kind, setKind] = useState<EntryKind>(existing?.kind ?? params.kind ?? 'out');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [date, setDate] = useState(existing?.date ?? todayIso());
  const [note, setNote] = useState(existing?.note ?? '');
  const [agreementId, setAgreementId] = useState<string | undefined>(existing?.agreementId ?? params.agreementId);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = parseAmount(amount);

  async function onSave() {
    let bad = false;
    if (parsed === null || parsed <= 0) {
      setAmountError('Enter an amount above zero, e.g. 150,000.');
      bad = true;
    }
    if (!isValidIsoDate(date)) {
      setDateError('Enter the date as year-month-day, e.g. 2026-09-06.');
      bad = true;
    }
    if (bad || parsed === null) return;
    setSaving(true);
    const fields = { kind, amount: parsed, date, note, agreementId: kind === 'out' ? agreementId : undefined };
    const ok = await updateProject(params.id, (p) =>
      existing ? editEntry(p, params.stageId, existing.id, fields) : addEntry(p, params.stageId, fields),
    );
    setSaving(false);
    if (ok) router.back();
  }

  async function onDelete() {
    if (!existing) return;
    const ok = await confirmDestructive('Delete this record?', `${formatTzs(existing.amount)} on ${formatDate(existing.date)}. It cannot be undone.`, 'Delete record');
    if (ok && (await updateProject(params.id, (p) => deleteEntry(p, params.stageId, existing.id)))) router.back();
  }

  const linked = stage?.agreements.find((a) => a.id === agreementId);
  const title = existing
    ? 'Edit record'
    : kind === 'in'
      ? 'Money received'
      : linked
        ? `Pay ${linked.subcontractor}`
        : 'Money spent';
  const agreements = stage?.agreements ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5] }} keyboardShouldPersistTaps="handled">
        {stage ? <Text style={type.small}>Stage: {stage.name}</Text> : null}

        <View style={{ gap: space[2] }}>
          <Text style={type.label}>Type</Text>
          <View style={styles.segment} accessibilityRole="radiogroup">
            {(['in', 'out'] as const).map((k) => {
              const active = kind === k;
              return (
                <Pressable
                  key={k}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => setKind(k)}
                  style={[styles.segmentItem, active && styles.segmentActive]}
                >
                  <Text style={[type.label, { color: active ? colors.white : colors.text }]}>
                    {k === 'in' ? 'Money in' : 'Money out'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <TextField
          label="Amount in TZS"
          placeholder="e.g. 150,000"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(t) => {
            setAmount(t);
            setAmountError(null);
          }}
          error={amountError}
          hint={parsed ? formatTzs(parsed) : undefined}
          autoFocus={!existing}
        />
        <TextField
          label="Date"
          placeholder="2026-09-06"
          value={date}
          onChangeText={(t) => {
            setDate(t);
            setDateError(null);
          }}
          error={dateError}
          hint={isValidIsoDate(date) ? formatDate(date) : 'Year-month-day'}
          autoCapitalize="none"
        />
        {kind === 'out' && agreements.length > 0 ? (
          <View style={{ gap: space[2] }}>
            <Text style={type.label}>Pay against an agreement (optional)</Text>
            <View style={styles.choices} accessibilityRole="radiogroup">
              {[undefined, ...agreements].map((a) => {
                const active = (a?.id ?? undefined) === agreementId;
                const s = a && stage ? agreementSummary(stage, a) : undefined;
                return (
                  <Pressable
                    key={a?.id ?? 'none'}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setAgreementId(a?.id)}
                    style={[styles.choice, active && styles.choiceActive]}
                  >
                    <View style={[styles.radio, active && styles.radioActive]} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={type.label}>{a ? a.subcontractor : 'Not a subcontractor payment'}</Text>
                      {a && s ? (
                        <Text style={type.caption}>
                          {a.work} · Balance {formatTzs(s.balance)}
                        </Text>
                      ) : (
                        <Text style={type.caption}>e.g. materials or transport</Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <TextField
          label="Note (optional)"
          placeholder={kind === 'in' ? 'e.g. Client deposit' : linked ? 'e.g. Second payment' : 'e.g. 50 bags of cement'}
          value={note}
          onChangeText={setNote}
          multiline
        />

        <View style={{ gap: space[2], marginTop: space[2] }}>
          <Button label={existing ? 'Save changes' : 'Save record'} loading={saving} block onPress={onSave} />
          {existing ? <Button label="Delete record" variant="tertiary" icon={Trash2} block onPress={onDelete} /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 4,
    backgroundColor: colors.white,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: touchTarget - 4,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: colors.charcoal900 },
  choices: { gap: space[2] },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: touchTarget,
    padding: space[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  choiceActive: { borderColor: colors.charcoal900, borderWidth: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.textSubtle },
  radioActive: { borderColor: colors.charcoal900, borderWidth: 6 },
});
