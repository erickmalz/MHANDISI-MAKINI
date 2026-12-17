// Web preview version of sharing: downloads the file and reads an uploaded one.

import * as DocumentPicker from 'expo-document-picker';
import type { Project } from './model';
import { exportFileName, serializeProject } from './projectFile';
import { importProjectText, type ExportResult, type ImportResult } from './share.shared';

export type { ExportResult, ImportResult };

export async function exportProject(project: Project): Promise<ExportResult> {
  try {
    const blob = new Blob([serializeProject(project)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName(project);
    a.click();
    URL.revokeObjectURL(url);
    return { status: 'shared' };
  } catch {
    return { status: 'error', message: 'Project file not created. Try again.' };
  }
}

export async function importProjectFromFile(deps: {
  getProject: (id: string) => Project | undefined;
  putProject: (p: Project) => Promise<boolean>;
}): Promise<ImportResult> {
  const picked = await DocumentPicker.getDocumentAsync({ multiple: false });
  if (picked.canceled || !picked.assets?.[0]) return { status: 'cancelled' };
  const asset = picked.assets[0];
  let text: string;
  try {
    text = asset.file ? await asset.file.text() : await (await fetch(asset.uri)).text();
  } catch {
    return { status: 'error', message: "Couldn't open that file. Try again." };
  }
  return importProjectText(text, deps);
}
