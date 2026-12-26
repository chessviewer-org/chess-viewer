import { useCallback, useMemo, useState } from 'react';

import { t } from '@/lib/language/translate';
import { stripForbiddenNameChars, toSafeName } from '@/lib/utils/safeFileName';
import {
  DEFAULT_EXPORT_FILE_NAME,
  DEFAULT_EXPORT_FOLDER_NAME
} from '@/modules/export/delivery/exportJobs';
import {
  EXPORT_BOARD_SIZE_MAX_CM as BOARD_SIZE_MAX,
  EXPORT_BOARD_SIZE_MIN_CM as BOARD_SIZE_MIN
} from '@/modules/export/exportConfig';

export type ExportFormat = 'jpeg' | 'png' | 'svg';
type ExportResolution = 1 | 2 | 3 | 4;
type BoardSizePreset = 4 | 6 | 8 | 'custom';
type NameField = 'file' | 'folder';

const FORMAT_ORDER: ExportFormat[] = ['jpeg', 'png', 'svg'];

function clampBoardSize(value: number): number {
  return Math.min(Math.max(value, BOARD_SIZE_MIN), BOARD_SIZE_MAX);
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
  const [selectedFormats, setSelectedFormats] = useState<ExportFormat[]>([
    'jpeg',
    'png'
  ]);
  const [resolution, setResolutionValue] = useState<ExportResolution>(2);
  const [boardSizePreset, selectBoardSizePreset] =
    useState<BoardSizePreset>(BOARD_SIZE_MAX);
  const [customBoardSizeInput, setCustomBoardSizeInput] = useState(
    String(BOARD_SIZE_MAX)
  );
  const [customBoardSizeValue, setCustomBoardSizeValue] =
    useState(BOARD_SIZE_MAX);
  const [fileNamesInput, setFileNamesInput] = useState('');
  const [fileNameError, setFileNameError] = useState<string | null>(null);
  const [folderEnabled, setFolderEnabled] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState('');
  const [blockedCharsIn, setBlockedCharsIn] = useState<NameField | null>(null);

  const activeBoardSize =
    boardSizePreset === 'custom' ? customBoardSizeValue : boardSizePreset;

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

  const toggleFormat = useCallback((format: ExportFormat) => {
    setSelectedFormats((prev) => {
      if (prev.includes(format) && prev.length === 1) return prev;
      const next = prev.includes(format)
        ? prev.filter((f) => f !== format)
        : [...prev, format];
      const ordered = FORMAT_ORDER.filter((f) => next.includes(f));

      setFileNamesInput((curr) => {
        const names = parseNames(curr);
        return names.length <= ordered.length
          ? curr
          : names.slice(0, ordered.length).join(', ');
      });
      setFileNameError(null);
      return ordered;
    });
  }, []);

  const updateCustomBoardSize = useCallback((value: string) => {
    const nextValue = value.trim();
    if (nextValue === '') {
      setCustomBoardSizeInput('');
      return;
    }
    if (!/^\d*\.?\d*$/.test(nextValue)) return;
    const parsed = Number(nextValue);
    if (!Number.isFinite(parsed)) return;
    setCustomBoardSizeInput(value);
    setCustomBoardSizeValue(clampBoardSize(parsed));
  }, []);

  const acceptName = useCallback((field: NameField, value: string) => {
    const allowed = stripForbiddenNameChars(value);
    setBlockedCharsIn(allowed === value ? null : field);
    return allowed;
  }, []);

  const updateFileNames = useCallback(
    (value: string) => {
      const allowed = acceptName('file', value);
      const parsedNames = parseNames(allowed);
      if (parsedNames.length > selectedFormats.length) {
        setFileNameError(
          t(
            'Too many names for selected formats. Remove extra names or select more formats.'
          )
        );
      } else {
        setFileNameError(null);
      }
      setFileNamesInput(allowed);
    },
    [acceptName, selectedFormats.length]
  );

  const updateFolderName = useCallback(
    (value: string) => setFolderNameInput(acceptName('folder', value)),
    [acceptName]
  );

  return {
    selectedFormats,
    resolution,
    boardSizePreset,
    customBoardSizeInput,
    activeBoardSize,
    fileNamesInput,
    fileNameError,
    customBoardSizeError,
    resolvedFileNames,
    multipleFormats,
    folderEnabled,
    setFolderEnabled,
    folderNameInput,
    resolvedFolderName,
    blockedCharsIn,
    toggleFormat,
    setResolutionValue,
    selectBoardSizePreset,
    updateCustomBoardSize,
    updateFileNames,
    updateFolderName
  };
}
