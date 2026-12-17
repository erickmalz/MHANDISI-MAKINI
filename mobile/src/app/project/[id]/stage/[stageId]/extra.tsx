import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { confirmDestructive } from '@/components/confirm';
import { Button, TextField } from '@/components/ui';
import { addExtra, deleteExtra, editExtra } from '@/lib/edits';
import { formatDate, formatTzs, isValidIsoDate, parseAmount } from '@/lib/format';
import { todayIso } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { space, type } from '@/theme';

/** Add extra work to an agreement, or edit one when opened with ?extraId=. */
export default function ExtraScreen() {
  const { id, stageId, agreementId, extraId } = useLocalSearchParams<{
    id: string;
    stageId: string;
    agreementId: string;
    extraId?: string;
  }>();
  const { getProject, updateProject } = useProjects();
  const agreement = getProject(id)?.stages.find((s) => s.id === stageId)?.agreements.find((a) => a.id === agreementId);
  const existing = extraId ? agreement?.extras.find((x) => x.id === extraId) : undefined;

  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [date, setDate] = useState(existing?.date ?? todayIso());
  const [note, setNote] = useState(existing?.note ?? '');
  const [errors, setErrors] = useState<{ amount?: string; date?: string; note?: string }>({});
  const [saving, setSaving] = useState(false);
  const parsed = parseAmount(amount);

  async function onSave() {
    const next: typeof errors = {};
    if (parsed === null || parsed <= 0) next.amount = 'Enter the extra amount, e.g. 300,000.';
    if (!isValidIsoDate(date)) next.date = 'Enter the date as year-month-day, e.g. 2026-09-06.';
    if (!note.trim()) next.note = 'Say what the extra work is.';
    setErrors(next);
    if (Object.keys(next).length > 0 || parsed === null) return;
    setSaving(true);
    const fields = { amount: parsed, date, note };
    const ok = await updateProject(id, (p) =>
      existing ? editExtra(p, stageId, agreementId, existing.id, fields) : addExtra(p, stageId, agreementId, fields),
    );
    setSaving(false);
    if (ok) router.back();
  }

  async function onDelete() {
    if (!existing) return;
    const ok = await confirmDestructive(
      'Delete this extra?',
      `${formatTzs(existing.amount)} for "${existing.note}". The agreed total goes down by this amount.`,
      'Delete extra',
    );
    if (ok && (await updateProject(id, (p) => deleteExtra(p, stageId, agreementId, existing.id)))) router.back();
  }

  const clear = (k: keyof typeof errors) => setErrors((e) => ({ ...e, [k]: undefined }));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Edit extra work' : 'Extra work' }} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5] }} keyboardShouldPersistTaps="handled">
        {agreement ? (
          <Text style={type.small}>
            {agreement.subcontractor} · {agreement.work}
          </Text>
        ) : null}
        <TextField
          label="What is the extra work?"
          placeholder="e.g. Extra footing at the back wall"
          value={note}
          onChangeText={(t) => {
            setNote(t);
            clear('note');
          }}
          error={errors.note}
          autoFocus={!existing}
          multiline
        />
        <TextField
          label="Extra amount in TZS"
          placeholder="e.g. 300,000"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(t) => {
            setAmount(t);
            clear('amount');
          }}
          error={errors.amount}
          hint={parsed ? `${formatTzs(parsed)} added to the agreed price` : undefined}
        />
        <TextField
          label="Date agreed"
          placeholder="2026-09-06"
          value={date}
          onChangeText={(t) => {
            setDate(t);
            clear('date');
          }}
          error={errors.date}
          hint={isValidIsoDate(date) ? formatDate(date) : 'Year-month-day'}
          autoCapitalize="none"
        />
        <View style={{ gap: space[2], marginTop: space[2] }}>
          <Button label={existing ? 'Save changes' : 'Add extra work'} loading={saving} block onPress={onSave} />
          {existing ? <Button label="Delete extra" variant="tertiary" icon={Trash2} block onPress={onDelete} /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
