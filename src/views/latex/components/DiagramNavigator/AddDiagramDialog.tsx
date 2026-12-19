import { STARTING_FEN } from '@chessviewer-org/chess-viewer';
import {
  type ChangeEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';

import { Clipboard, Eraser, History, Plus, Upload } from '@/assets/icons';
import { isPopeye } from '@/lib/popeye/document';
import { countNoun } from '@/lib/utils/plural';
import { useHistoryStore } from '@/modules/history/hooks/useHistoryStore';
import type { StudioPosition } from '@/modules/latex/project/projectModel';
import { Checkbox } from '@/ui/Checkbox';
import { Segmented } from '@/ui/form/Segmented';
import { ModalShell } from '@/ui/Modal/ModalShell';
import type { LatexProjectActions } from '@/views/latex/hooks/useLatexProject';
import {
  BULK_FILE_TYPES,
  BULK_INPUT_LIMIT,
  readBulkFile
} from '@/views/latex/utils/bulkImport';
import { historyCandidates } from '@/views/latex/utils/historyCandidates';
import {
  fenProblem,
  invalidBulkEntries,
  parseBulkInput,
  type StudioSettings
} from '@/views/latex/utils/latexProject';
import { importPgn, type PgnPositionMode } from '@/views/latex/utils/pgnImport';

import { HistoryPicker } from './HistoryPicker';
import styles from './styles/import-dialogs.module.scss';

const PARSE_DELAY_MS = 200;
const HISTORY_LIMIT = 50;

interface Props {
  room: number;
  settings: StudioSettings;
  actions: LatexProjectActions;
  onAdded: () => void;
  onClose: () => void;
}

function firstEntry(text: string): string {
  const trimmed = text.trim();
  return isPopeye(trimmed)
    ? trimmed
    : (trimmed.split(/\r?\n/, 1)[0]?.split('|', 1)[0]?.trim() ?? '');
}

async function clipboardPositions(): Promise<string | null> {
  try {
    const { state } = await navigator.permissions.query({
      name: 'clipboard-read' as PermissionName
    });
    if (state !== 'granted') return null;
    const text = await navigator.clipboard.readText();
    return text.length <= BULK_INPUT_LIMIT && parseBulkInput(text).length > 0
      ? text
      : null;
  } catch {
    return null;
  }
}

export function AddDiagramDialog({
  room,
  settings,
  actions,
  onAdded,
  onClose
}: Props) {
  const [text, setText] = useState('');
  const [format, setFormat] = useState<'positions' | 'pgn'>('positions');
  const [pgnMode, setPgnMode] = useState<PgnPositionMode>('final');
  const [includeInitial, setIncludeInitial] = useState(false);
  const parseKey = format + ':' + pgnMode + ':' + includeInitial + ':' + room;
  const [notice, setNotice] = useState('');
  const [parsed, setParsed] = useState<{
    text: string;
    key: string;
    positions: StudioPosition[];
    error: string;
  }>({ text: '', key: '', positions: [], error: '' });
  const input = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const [picking, setPicking] = useState(false);
  const { cards } = useHistoryStore();
  const historyEntries = useMemo(
    () => historyCandidates(cards, HISTORY_LIMIT),
    [cards]
  );

  useEffect(() => {
    let active = true;
    input.current?.focus();
    void clipboardPositions().then((copied) => {
      if (!active || copied === null) return;
      setText((current) => current || copied);
      setNotice('Filled from your clipboard.');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const result =
        format === 'pgn' && text.trim()
          ? importPgn(text, { mode: pgnMode, includeInitial }, room)
          : { positions: parseBulkInput(text), error: '' };
      setParsed({ text, key: parseKey, ...result });
    }, PARSE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, format, pgnMode, includeInitial, room, parseKey]);

  const current = parsed.text === text && parsed.key === parseKey;
  const found = current ? parsed.positions.length : 0;
  const adding = Math.min(found, room);
  const problem =
    current && text.trim() && !found
      ? parsed.error ||
        (format === 'pgn'
          ? 'No PGN positions recognised.'
          : fenProblem(firstEntry(text))) ||
        'No position recognised.'
      : '';

  const replaceText = (next: string, message: string) => {
    setText(next.slice(0, BULK_INPUT_LIMIT));
    setNotice(message);
    input.current?.focus();
  };

  const pasteClipboard = async () => {
    try {
      const copied = await navigator.clipboard.readText();
      if (!copied.trim()) setNotice('Your clipboard is empty.');
      else replaceText(copied, 'Pasted from your clipboard.');
    } catch {
      setNotice(
        'Clipboard access was blocked. Press Ctrl+V in the box instead.'
      );
    }
  };

  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = await readBulkFile(file);
    if (result.error !== null) setNotice(result.error);
    else {
      if (/\.pgn$/i.test(file.name)) setFormat('pgn');
      replaceText(result.text, `Loaded ${file.name}.`);
    }
  };

  const finish = (count: number) => {
    if (!count) return;
    onClose();
    onAdded();
  };

  const skipped =
    format === 'positions' && found ? invalidBulkEntries(text) : 0;
  const status =
    problem ||
    (found
      ? `${countNoun(found, 'position')} recognised${skipped > 0 ? ` · ${countNoun(skipped, 'invalid line')} skipped` : ''}${found > room ? ` · ${room} fit in this project` : ''}`
      : notice);

  if (picking)
    return (
      <HistoryPicker
        entries={historyEntries}
        room={room}
        settings={settings}
        onAdd={(fens) => {
          actions.addFens(fens);
          finish(fens.length);
        }}
        onClose={() => setPicking(false)}
      />
    );

  return (
    <ModalShell isOpen onClose={onClose} title="Add diagrams" icon={Plus}>
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!current || !adding || problem) return;
          actions.addPositions(parsed.positions);
          finish(adding);
        }}
      >
        <Segmented
          label="Input format"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'positions', label: 'FEN / Popeye' },
            { value: 'pgn', label: 'PGN' }
          ]}
        />
        {format === 'pgn' && (
          <>
            <Segmented
              label="Positions to import"
              value={pgnMode}
              onChange={setPgnMode}
              options={[
                { value: 'final', label: 'Final' },
                { value: 'mainline', label: 'Main line' },
                { value: 'variations', label: 'All variations' }
              ]}
            />
            <Checkbox
              checked={includeInitial}
              onChange={(event) => setIncludeInitial(event.target.checked)}
              label="Include starting positions"
            />
          </>
        )}
        <div className={styles.labelRow}>
          <label htmlFor={id} className={styles.label}>
            {format === 'pgn'
              ? 'PGN games'
              : 'FEN, Fairy FEN or Popeye problem'}
          </label>
          <div className={styles.tools}>
            <button
              type="button"
              className={styles.tool}
              onClick={() => void pasteClipboard()}
            >
              <Clipboard aria-hidden="true" />
              Paste
            </button>
            <button
              type="button"
              className={styles.tool}
              onClick={() => fileInput.current?.click()}
            >
              <Upload aria-hidden="true" />
              Open file
            </button>
            <button
              type="button"
              className={styles.tool}
              disabled={!text}
              onClick={() => replaceText('', '')}
            >
              <Eraser aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>
        <textarea
          ref={input}
          id={id}
          value={text}
          maxLength={BULK_INPUT_LIMIT}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={problem ? true : undefined}
          aria-describedby={`${id}-hint ${id}-status`}
          placeholder={
            format === 'pgn'
              ? '[White "Player"]\n1. e4 e5 2. Nf3 (2. Bc4) Nc6 *'
              : '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1 | Loyd, Sam | Source | #2\nBeginProblem\nStipulation h#2\nPieces White Ke1 Gd2 Black Ke8\nEndProblem'
          }
          onChange={(event) => {
            setText(event.target.value);
            setNotice('');
          }}
          className={styles.input}
        />
        <p
          id={`${id}-status`}
          className={styles.status}
          data-error={problem ? '' : undefined}
          role="status"
        >
          {status}
        </p>
        <p id={`${id}-hint`} className={styles.hint}>
          {format === 'pgn'
            ? 'Imports legal game positions, player credits, comments and variations. Invalid games are rejected in full.'
            : 'One FEN per line, optionally followed by | author | source | stipulation. Popeye problems go between BeginProblem and EndProblem; their author, source and stipulation fill the caption.'}
        </p>
        <div className={styles.actions}>
          <div className={styles.shortcuts}>
            <button
              type="button"
              className={styles.secondary}
              disabled={historyEntries.length === 0}
              title={
                historyEntries.length > 0
                  ? undefined
                  : 'Positions you open in the editor appear in your history.'
              }
              onClick={() => setPicking(true)}
            >
              <History aria-hidden="true" />
              From history
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                actions.addFen(STARTING_FEN);
                finish(1);
              }}
            >
              Starting position
            </button>
          </div>
          <button type="submit" className={styles.primary} disabled={!adding}>
            <Plus aria-hidden="true" />
            {adding > 1 ? `Add ${adding} diagrams` : 'Add diagram'}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={BULK_FILE_TYPES + ',.pgn'}
          hidden
          aria-label="Open a file of positions"
          onChange={(event) => void openFile(event)}
        />
      </form>
    </ModalShell>
  );
}
