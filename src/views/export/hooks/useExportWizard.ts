import { useCallback, useMemo, useState } from 'react';

import {
  oneOf,
  recordOf,
  textValue,
  useViewState
} from '@/lib/hooks/useViewState';
import { t } from '@/lib/language/translate';
import { stripForbiddenNameChars, toSafeName } from '@/lib/utils/safeFileName';
import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME
} from '@/modules/export/delivery/exportJobs';
import {
  EXPORT_BOARD_SIZE_MAX_CM as BOARD_SIZE_MAX,
  EXPORT_BOARD_SIZE_MIN_CM as BOARD_SIZE_MIN,
  EXPORT_FORM_KEY
} from '@/modules/export/exportConfig';

export type ExportFormat = 'jpeg' | 'png' | 'svg';
type NameField = 'file' | 'folder';

const FORMAT_ORDER: ExportFormat[] = ['jpeg', 'png', 'svg'];
const resolutionOf = oneOf([1, 2, 3, 4], 2);
const boardSizeOf = oneOf([4, 6, 8, 'custom'], BOARD_SIZE_MAX);

interface ExportForm {
  formats: ExportFormat[];
  resolution: ReturnType<typeof resolutionOf>;
  boardSize: ReturnType<typeof boardSizeOf>;
  customSizeInput: string;
  customSize: number;
  fileNames: string;
  folderEnabled: boolean;
  folderName: string;
}

const DEFAULT_FORM: ExportForm = {
  formats: ['jpeg', 'png'],
  resolution: 2,
  boardSize: BOARD_SIZE_MAX,
  customSizeInput: String(BOARD_SIZE_MAX),
  customSize: BOARD_SIZE_MAX,
  fileNames: '',
  folderEnabled: false,
  folderName: ''
};

function clampBoardSize(value: number): number {
  return Math.min(Math.max(value, BOARD_SIZE_MIN), BOARD_SIZE_MAX);
}

function restoreForm(stored: unknown): ExportForm {
  const form = recordOf(stored);
  const { formats, customSize } = form;
  const known = Array.isArray(formats)
    ? FORMAT_ORDER.filter((format) => formats.includes(format))
    : [];
  if (known.length === 0) return DEFAULT_FORM;
  return {
    formats: known,
    resolution: resolutionOf(form['resolution']),
    boardSize: boardSizeOf(form['boardSize']),
    customSizeInput: textValue(form['customSizeInput']),
    customSize:
      typeof customSize === 'number'
        ? clampBoardSize(customSize)
        : BOARD_SIZE_MAX,
    fileNames: stripForbiddenNameChars(textValue(form['fileNames'])),
    folderEnabled: form['folderEnabled'] === true,
    folderName: stripForbiddenNameChars(textValue(form['folderName']))
  };
}

function parseNames(value: string): string[] {
  return value.trim()
    ? value
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
    : [];
}

function getBoardSizeError(input: string): string | null {
  if (!input.trim()) return null;
  const parsed = Number(input);
  if (!Number.isFinite(parsed)) return t('Board size must be a valid number.');
  if (parsed < BOARD_SIZE_MIN || parsed > BOARD_SIZE_MAX) {
    return t('Board size must be between {min} cm and {max} cm.', {
      min: BOARD_SIZE_MIN,
      max: BOARD_SIZE_MAX
    });
  }
  return null;
}

export function useExportWizard() {
  const [form, setForm] = useViewState(
    EXPORT_FORM_KEY,
    DEFAULT_FORM,
    restoreForm
  );
  const patch = useCallback(
    (changes: Partial<ExportForm>) =>
      setForm((current) => ({ ...current, ...changes })),
    [setForm]
  );
  const [blockedCharsIn, setBlockedCharsIn] = useState<NameField | null>(null);
  const {
    formats: selectedFormats,
    boardSize: boardSizePreset,
    customSizeInput: customBoardSizeInput,
    fileNames: fileNamesInput,
    folderName: folderNameInput
  } = form;

  const activeBoardSize =
    boardSizePreset === 'custom' ? form.customSize : boardSizePreset;
  const fileNameError =
    parseNames(fileNamesInput).length > selectedFormats.length
      ? t(
          'Too many names for selected formats. Remove extra names or select more formats.'
        )
      : null;

  const resolvedFileNames = useMemo<Record<ExportFormat, string>>(() => {
    const names = parseNames(fileNamesInput);
    const mapped: Record<ExportFormat, string> = {
      jpeg: DEFAULT_EXPORT_FILE_NAME,
      png: DEFAULT_EXPORT_FILE_NAME,
      svg: DEFAULT_EXPORT_FILE_NAME
    };
    selectedFormats.forEach((format, index) => {
      mapped[format] = toSafeName(names[index] ?? '', DEFAULT_EXPORT_FILE_NAME);
    });
    return mapped;
  }, [selectedFormats, fileNamesInput]);

  const multipleFormats = selectedFormats.length > 1;
  const resolvedFolderName = toSafeName(
    folderNameInput,
    DEFAULT_EXPORT_FOLDER_NAME
  );

  const customBoardSizeError = useMemo(
    () => getBoardSizeError(customBoardSizeInput),
    [customBoardSizeInput]
  );

  const toggleFormat = useCallback(
    (format: ExportFormat) => {
      setForm((current) => {
        const { formats, fileNames } = current;
        const wasSelected = formats.includes(format);
        if (wasSelected && formats.length === 1) return current;
        const next = FORMAT_ORDER.filter((other) =>
          other === format ? !wasSelected : formats.includes(other)
        );
        const names = parseNames(fileNames);
        return {
          ...current,
          formats: next,
          fileNames:
            names.length <= next.length
              ? fileNames
              : names.slice(0, next.length).join(', ')
        };
      });
    },
    [setForm]
  );

  const updateCustomBoardSize = useCallback(
    (value: string) => {
      const nextValue = value.trim();
      if (nextValue === '') {
        patch({ customSizeInput: '' });
        return;
      }
      if (!/^\d*\.?\d*$/.test(nextValue)) return;
      const parsed = Number(nextValue);
      if (!Number.isFinite(parsed)) return;
      patch({ customSizeInput: value, customSize: clampBoardSize(parsed) });
    },
    [patch]
  );

  const acceptName = useCallback((field: NameField, value: string) => {
    const allowed = stripForbiddenNameChars(value);
    setBlockedCharsIn(allowed === value ? null : field);
    return allowed;
  }, []);

  return {
    selectedFormats,
    resolution: form.resolution,
    boardSizePreset,
    customBoardSizeInput,
    activeBoardSize,
    fileNamesInput,
    fileNameError,
    customBoardSizeError,
    resolvedFileNames,
    multipleFormats,
    folderEnabled: form.folderEnabled,
    setFolderEnabled: (folderEnabled: boolean) => patch({ folderEnabled }),
    folderNameInput,
    resolvedFolderName,
    blockedCharsIn,
    toggleFormat,
    setResolutionValue: (resolution: ExportForm['resolution']) =>
      patch({ resolution }),
    selectBoardSizePreset: (boardSize: ExportForm['boardSize']) =>
      patch({ boardSize }),
    updateCustomBoardSize,
    updateFileNames: (value: string) =>
      patch({ fileNames: acceptName('file', value) }),
    updateFolderName: (value: string) =>
      patch({ folderName: acceptName('folder', value) })
  };
}
