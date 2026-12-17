import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextField } from '@/components/ui';
import { addAgreement, editAgreement } from '@/lib/edits';
import { formatDate, formatTzs, isValidIsoDate, parseAmount } from '@/lib/format';
import { knownSubcontractors, subcontractorKey, todayIso } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { colors, radius, space, type } from '@/theme';

/** Add a subcontractor agreement to a stage, or edit one when opened with ?agreementId=. */
export default function AgreementFormScreen() {
  const { id, stageId, agreementId } = useLocalSearchParams<{ id: string; stageId: string; agreementId?: string }>();
  const { getProject, updateProject } = useProjects();
  const project = getProject(id);
  const stage = project?.stages.find((s) => s.id === stageId);
  const existing = agreementId ? stage?.agreements.find((a) => a.id === agreementId) : undefined;

  const [name, setName] = useState(existing?.subcontractor ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [work, setWork] = useState(existing?.work ?? '');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [date, setDate] = useState(existing?.date ?? todayIso());
  const [note, setNote] = useState(existing?.note ?? '');
  const [errors, setErrors] = useState<{ name?: string; work?: string; amount?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const parsed = parseAmount(amount);
  const known = project ? knownSubcontractors(project) : [];
  const typedKey = subcontractorKey(name);
  const suggestions = known.filter((k) => subcontractorKey(k.name) !== typedKey).slice(0, 8);

  async function onSave() {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Enter the subcontractor's name.";
    if (!work.trim()) next.work = 'Say what work was agreed, e.g. Foundation masonry.';
    if (parsed === null || parsed <= 0) next.amount = 'Enter the agreed price, e.g. 2,000,000.';
    if (!isValidIsoDate(date)) next.date = 'Enter the date as year-month-day, e.g. 2026-09-06.';
    setErrors(next);
    if (Object.keys(next).length > 0 || parsed === null) return;
    setSaving(true);
    const fields = { subcontractor: name, phone, work, amount: parsed, date, note };
    const ok = await updateProject(id, (p) =>
      existing ? editAgreement(p, stageId, existing.id, fields) : addAgreement(p, stageId, fields),
    );
    setSaving(false);
    if (ok) router.back();
  }

  const clear = (k: keyof typeof errors) => setErrors((e) => ({ ...e, [k]: undefined }));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Edit agreement' : 'New agreement' }} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5] }} keyboardShouldPersistTaps="handled">
        {stage ? <Text style={type.small}>Stage: {stage.name}</Text> : null}

        <View style={{ gap: space[2] }}>
          <TextField
            label="Subcontractor"
            placeholder="e.g. Juma Mussa"
            value={name}
            onChangeText={(t) => {
              setName(t);
              clear('name');
            }}
            error={errors.name}
            autoFocus={!existing}
            autoCapitalize="words"
          />
          {suggestions.length > 0 ? (
            <View style={styles.chips}>
              {suggestions.map((k) => (
                <Pressable
                  key={k.name}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${k.name}`}
                  onPress={() => {
                    setName(k.name);
                    if (!phone && k.phone) setPhone(k.phone);
                    clear('name');
                  }}
                  style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.canvas }]}
                >
                  <Text style={type.small}>{k.name}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
        <TextField
          label="Phone (optional)"
          placeholder="e.g. 0712 345 678"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TextField
          label="Work agreed"
          placeholder="e.g. Foundation masonry, labour only"
          value={work}
          onChangeText={(t) => {
            setWork(t);
            clear('work');
          }}
          error={errors.work}
        />
        <TextField
          label="Agreed price in TZS"
          placeholder="e.g. 2,000,000"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(t) => {
            setAmount(t);
            clear('amount');
          }}
          error={errors.amount}
          hint={parsed ? formatTzs(parsed) : 'The original price. Add extra work later as its own amount.'}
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
        <TextField label="Note (optional)" placeholder="e.g. Paid in three parts" value={note} onChangeText={setNote} multiline />

        <View style={{ marginTop: space[2] }}>
          <Button label={existing ? 'Save changes' : 'Add agreement'} loading={saving} block onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    backgroundColor: colors.white,
  },
});
