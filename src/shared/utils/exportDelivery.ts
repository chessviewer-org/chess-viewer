import { DEFAULT_EXPORT_FOLDER_NAME, type ExportPackaging } from './exportJobs';
import { saveBlob } from './saveBlob';
import { type ExportFile, writeFolder } from './saveToFolder';

async function saveZip(files: readonly ExportFile[], folder?: string) {
  const { zipFiles } = await import('./zipFiles');
  const prefix = folder === undefined ? '' : `${folder}/`;
  const archive = await zipFiles(
    files.map(({ name, extension, blob }) => ({
      path: `${prefix}${name}.${extension}`,
      blob
    }))
  );
  saveBlob(archive, folder ?? DEFAULT_EXPORT_FOLDER_NAME, 'zip');
}

export async function deliverExportFiles(
  files: readonly ExportFile[],
  packaging: ExportPackaging,
  folder: string | undefined,
  location: Parameters<typeof writeFolder>[0] | undefined
) {
  if (!files.length) return;
  if (location && folder !== undefined)
    await writeFolder(location, folder, files);
  else if (packaging.zip || folder !== undefined) await saveZip(files, folder);
  else
    for (const { name, extension, blob } of files)
      saveBlob(blob, name, extension);
}
