import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, TextField } from '@/components/ui';
import { addStage, editStage } from '@/lib/edits';
import { formatTzs, parseAmount } from '@/lib/format';
import { useProjects } from '@/lib/ProjectsContext';
import { space } from '@/theme';

/** Add a stage, or edit one when opened with ?stageId=. */
export default function StageFormScreen() {
  const { id, stageId } = useLocalSearchParams<{ id: string; stageId?: string }>();
  const { getProject, updateProject } = useProjects();
  const stage = stageId ? getProject(id)?.stages.find((s) => s.id === stageId) : undefined;

  const [name, setName] = useState(stage?.name ?? '');
  const [budget, setBudget] = useState(stage?.budget !== undefined ? String(stage.budget) : '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parsedBudget = budget.trim() ? parseAmount(budget) : undefined;

  async function onSave() {
    let bad = false;
    if (!name.trim()) {
      setNameError('Enter a stage name.');
      bad = true;
    }
    if (parsedBudget === null) {
      setBudgetError('Enter the budget as a number, e.g. 5,000,000.');
      bad = true;
    }
    if (bad) return;
    setSaving(true);
    const b = parsedBudget ?? undefined;
    const ok = await updateProject(id, (p) =>
      stage ? editStage(p, stage.id, { name, budget: b }) : addStage(p, name, b),
    );
    setSaving(false);
    if (ok) router.back();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: stage ? 'Edit stage' : 'New stage' }} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5] }} keyboardShouldPersistTaps="handled">
        <TextField
          label="Stage name"
          placeholder="e.g. Foundation"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setNameError(null);
          }}
          error={nameError}
          autoFocus={!stage}
        />
        <TextField
          label="Budget in TZS (optional)"
          placeholder="e.g. 5,000,000"
          keyboardType="number-pad"
          value={budget}
          onChangeText={(t) => {
            setBudget(t);
            setBudgetError(null);
          }}
          error={budgetError}
          hint={typeof parsedBudget === 'number' ? formatTzs(parsedBudget) : 'The planned cost for this stage.'}
        />
        <View style={{ marginTop: space[2] }}>
          <Button label={stage ? 'Save changes' : 'Add stage'} loading={saving} block onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
