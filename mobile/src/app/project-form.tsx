import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, TextField } from '@/components/ui';
import { editProjectDetails } from '@/lib/edits';
import { createProject } from '@/lib/model';
import { useProjects } from '@/lib/ProjectsContext';
import { space } from '@/theme';

/** Add a project, or edit one when opened with ?id=. */
export default function ProjectFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { getProject, putProject, updateProject } = useProjects();
  const existing = id ? getProject(id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [client, setClient] = useState(existing?.client ?? '');
  const [location, setLocation] = useState(existing?.location ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSave() {
    if (!name.trim()) {
      setError('Enter a project name.');
      return;
    }
    setSaving(true);
    const fields = { name, client, location };
    if (existing) {
      const ok = await updateProject(existing.id, (p) => editProjectDetails(p, fields));
      setSaving(false);
      if (ok) router.back();
    } else {
      const project = createProject(fields);
      const ok = await putProject(project);
      setSaving(false);
      if (ok) router.replace({ pathname: '/project/[id]', params: { id: project.id } });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Edit project' : 'New project' }} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[5] }} keyboardShouldPersistTaps="handled">
        <TextField
          label="Project name"
          placeholder="e.g. Masaki house"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setError(null);
          }}
          error={error}
          autoFocus={!existing}
          returnKeyType="next"
        />
        <TextField label="Client (optional)" placeholder="e.g. Mr Juma" value={client} onChangeText={setClient} />
        <TextField label="Location (optional)" placeholder="e.g. Masaki, Dar es Salaam" value={location} onChangeText={setLocation} />
        <View style={{ marginTop: space[2] }}>
          <Button label={existing ? 'Save changes' : 'Create project'} loading={saving} block onPress={onSave} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
