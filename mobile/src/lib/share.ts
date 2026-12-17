// Export a project as one file through the phone's share sheet, and import one back.
// The web preview uses share.web.ts instead.

import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Project } from './model';
import { exportFileName, serializeProject } from './projectFile';
import { importProjectText, type ExportResult, type ImportDeps, type ImportResult } from './share.shared';

export type { ExportResult, ImportResult };

export async function exportProject(project: Project): Promise<ExportResult> {
  if (!(await Sharing.isAvailableAsync())) {
    return { status: 'error', message: "Sharing isn't available on this phone." };
  }
  try {
    const file = new File(Paths.cache, exportFileName(project));
    if (file.exists) file.delete();
    file.create();
    await file.write(serializeProject(project));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: `Share ${project.name}`,
    });
    return { status: 'shared' };
  } catch {
    return { status: 'error', message: 'Project file not created. Try again.' };
  }
}

export async function importProjectFromFile(deps: ImportDeps): Promise<ImportResult> {
  const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
  if (picked.canceled || !picked.assets?.[0]) return { status: 'cancelled' };
  let text: string;
  try {
    text = await new File(picked.assets[0].uri).text();
  } catch {
    return { status: 'error', message: "Couldn't open that file. Try again." };
  }
  return importProjectText(text, deps);
}
