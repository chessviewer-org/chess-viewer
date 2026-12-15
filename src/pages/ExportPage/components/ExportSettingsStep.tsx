import { useId } from 'react';

import {
  BoardSizeGroup,
  FormatGroup,
  QualityGroup
} from '@/components/features/Export/ExportOptionGroups';
import controls from '@/components/features/Export/styles/export-controls.module.scss';
import type { useExportWizard } from '@/pages/ExportPage/hooks/useExportWizard';
import styles from '@/pages/ExportPage/styles/export-settings-step.module.scss';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import { Checkbox } from '@/shared/ui/Checkbox';
import { PRINT_CAPTION_KEY } from '@/shared/utils/compositionCaption';
import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME,
  FORMAT_EXTENSIONS
} from '@/shared/utils/exportJobs';
import { FORBIDDEN_NAME_CHARS } from '@/shared/utils/safeFileName';

import { DownloadActions, OutputSummary } from './ExportOutput';

const MAX_INPUT_LENGTH = 240;

const BlockedCharsNotice = () => (
  <p role="status" className={styles['notice']}>
    {`${FORBIDDEN_NAME_CHARS} can't be used in file or folder names.`}
  </p>
);

export interface ExportSettingsStepProps {
  wizard: ReturnType<typeof useExportWizard>;
  onExport: (asZip: boolean) => void;
  isComposition: boolean;
}

export function ExportSettingsStep({
  wizard,
  onExport,
  isComposition
}: ExportSettingsStepProps) {
  const id = useId();
  const [printCaption, setPrintCaption] = useLocalStorage(
    PRINT_CAPTION_KEY,
    true
  );
  const formatList = wizard.selectedFormats
    .map((format) => format.toUpperCase())
    .join(', ');
  const outputFiles = wizard.selectedFormats.map(
    (format) =>
      `${wizard.resolvedFileNames[format]}.${FORMAT_EXTENSIONS[format] ?? format}`
  );
  const showZip = wizard.multipleFormats || wizard.folderEnabled;
  const zipName = `${wizard.folderEnabled ? wizard.resolvedFolderName : DEFAULT_EXPORT_FOLDER_NAME}.zip`;
  const downloadLabel = wizard.folderEnabled
    ? 'Download folder'
    : wizard.multipleFormats
      ? `Download ${outputFiles.length} files`
      : 'Download';

  return (
    <div className={styles['step']}>
      <div className={styles['fields']}>
        {isComposition && (
          <Checkbox
            checked={printCaption}
            onChange={(event) => setPrintCaption(event.target.checked)}
            label="Print the problem details below the diagram"
          />
        )}
        <FormatGroup
          selected={wizard.selectedFormats}
          onToggle={wizard.toggleFormat}
        />
        <QualityGroup
          value={wizard.resolution}
          onChange={wizard.setResolutionValue}
          classes={styles}
        />
        <BoardSizeGroup
          preset={wizard.boardSizePreset}
          customInput={wizard.customBoardSizeInput}
          error={wizard.customBoardSizeError}
          onSelectPreset={wizard.selectBoardSizePreset}
          onCustomChange={wizard.updateCustomBoardSize}
          classes={styles}
        />

        <div className={controls['group']}>
          <label htmlFor={`${id}-file`} className={controls['eyebrow']}>
            File Name
          </label>
          <input
            id={`${id}-file`}
            value={wizard.fileNamesInput}
            onChange={(e) => wizard.updateFileNames(e.target.value)}
            placeholder={
              wizard.multipleFormats
                ? `e.g. ${wizard.selectedFormats.map((_, i) => `diagram-${i + 1}`).join(', ')}`
                : DEFAULT_EXPORT_FILE_NAME
            }
            maxLength={MAX_INPUT_LENGTH}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={wizard.fileNameError ? true : undefined}
            aria-describedby={`${id}-file-hint`}
            className={controls['textInput']}
          />
          <p id={`${id}-file-hint`} className={styles['hint']}>
            {wizard.multipleFormats
              ? `One name per format, separated by commas, in the order ${formatList}.`
              : 'Leave empty to use the default name.'}
          </p>
          {wizard.fileNameError && (
            <p className={controls['error']}>{wizard.fileNameError}</p>
          )}
          {wizard.blockedCharsIn === 'file' && <BlockedCharsNotice />}
        </div>

        <div className={controls['group']}>
          <label htmlFor={`${id}-folder`} className={controls['eyebrow']}>
            Folder Name
          </label>
          <div className={styles['folderRow']}>
            <input
              type="checkbox"
              checked={wizard.folderEnabled}
              onChange={(e) => wizard.setFolderEnabled(e.target.checked)}
              aria-label="Save the files into a folder"
              className={styles['folderToggle']}
            />
            <input
              id={`${id}-folder`}
              value={wizard.folderNameInput}
              onChange={(e) => wizard.updateFolderName(e.target.value)}
              disabled={!wizard.folderEnabled}
              placeholder={DEFAULT_EXPORT_FOLDER_NAME}
              maxLength={MAX_INPUT_LENGTH}
              spellCheck={false}
              autoComplete="off"
              aria-describedby={`${id}-folder-hint`}
              className={`${controls['textInput']} ${styles['folderInput']}`}
            />
          </div>
          <p id={`${id}-folder-hint`} className={styles['hint']}>
            {wizard.folderEnabled
              ? 'Chrome and Edge ask where to create the folder. Other browsers save it as a ZIP archive.'
              : 'Optional. Until it is enabled, each format downloads as a separate file.'}
          </p>
          {wizard.blockedCharsIn === 'folder' && <BlockedCharsNotice />}
        </div>

        <OutputSummary
          folderName={wizard.folderEnabled ? wizard.resolvedFolderName : null}
          files={outputFiles}
        />

        <DownloadActions
          label={downloadLabel}
          zipName={showZip ? zipName : null}
          onExport={onExport}
        />
      </div>
    </div>
  );
}
