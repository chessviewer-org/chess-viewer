import {
  compositionStipulation,
  DEFAULT_ANALYSIS_SETTINGS,
  POPEYE_VERSION
} from 'problemist/popeye';
import { memo, useMemo, useState } from 'react';

import { ALL_POPEYE_SOLUTIONS } from '@/lib/engines/core/limits';
import { EMPTY_ANALYSIS } from '@/lib/engines/popeye/client';
import { listsReplies, replyOutput } from '@/lib/engines/popeye/continuation';
import type { PreviousMove } from '@/lib/engines/popeye/moves';
import { analysisSettings } from '@/lib/engines/popeye/settings';
import { useValueChange } from '@/lib/hooks/useValueChange';
import { t } from '@/lib/language/translate';
import { SolutionRows } from '@/modules/analysis/preview/SolutionRows';
import { popeyeStatus } from '@/modules/analysis/session/engineStatus';
import { useElapsedTime } from '@/modules/analysis/session/hooks/useElapsedTime';
import { useEngineControls } from '@/modules/analysis/session/hooks/useEngineControls';
import { useEngineSession } from '@/modules/analysis/session/hooks/useEngineSession';
import {
  createPopeyeAdapter,
  popeyeEvaluations,
  popeyeReport,
  retainPopeye
} from '@/modules/analysis/session/popeye';
import {
  popeyeLines,
  refutationsFirst,
  renumbered,
  renumberedLines,
  SHOWN_TRIES,
  sortPopeyeLines
} from '@/modules/analysis/session/popeyeLines';
import { safeLineArrows } from '@/modules/analysis/session/safeArrows';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import { problemProgress } from '@/modules/analysis/tree/continuation';
import { nextNumber } from '@/modules/analysis/tree/presentation';

import { DownloadAnalysisButton } from './DownloadAnalysisButton';
import { EngineMessage, RetryButton } from './EngineMessages';
import { EnginePanel } from './EnginePanel';
import type { BaseAnalysisProps } from './panelProps';
import { PopeyeSettingsForm } from './PopeyeSettingsForm';
import { SendToLatexButton } from './SendToLatexButton';
import { SolutionPager } from './SolutionPager';
import { ThreatButton } from './ThreatButton';

const SHOWN_ARROWS = 3;

interface Props extends BaseAnalysisProps {
  previousMove?: PreviousMove | undefined;
  solverFen?: string;
}

export const PopeyeAnalysisPanel = memo(function PopeyeAnalysisPanel({
  active,
  rulesEnabled,
  onRulesChange,
  history,
  onPlay,
  fen,
  previousMove,
  solverFen,
  id,
  onClose,
  closing,
  entering,
  onNotify,
  onArrows,
  pieceStyle,
  lightSquare,
  darkSquare,
  flipped
}: Props) {
  const {
    settings,
    enabled,
    setEnabled,
    restart,
    change: changeSetting,
    retry
  } = useEngineControls(
    { settings: 'popeye-analysis-settings', enabled: 'popeye-enabled' },
    DEFAULT_ANALYSIS_SETTINGS,
    analysisSettings
  );
  const { tree } = history;
  const progress = useMemo(() => problemProgress(tree), [tree]);
  const continuation =
    progress.state === 'continued' ? progress.continuation : undefined;
  const isStopped =
    progress.state === 'waiting' || progress.state === 'finished';
  const original = useMemo(() => {
    try {
      return compositionStipulation(fen);
    } catch {
      return '#2';
    }
  }, [fen]);
  const stipulation = continuation?.label ?? original;
  const { seconds, memoryMb, variations, threats, solutions: rows } = settings;
  const request = useMemo(
    () => ({
      fen: solverFen ?? fen,
      stipulation,
      continuation,
      settings: {
        seconds,
        memoryMb,
        variations,
        threats,
        solutions: ALL_POPEYE_SOLUTIONS
      },
      previousMove
    }),
    [
      fen,
      solverFen,
      stipulation,
      continuation,
      seconds,
      memoryMb,
      variations,
      threats,
      previousMove
    ]
  );
  const session = useEngineSession({
    request,
    active,
    enabled: enabled && !isStopped,
    retry: restart,
    initial: EMPTY_ANALYSIS,
    retain: retainPopeye,
    create: createPopeyeAdapter,
    store: popeyeEvaluations,
    onNotify
  });

  const state = isStopped ? EMPTY_ANALYSIS : session;
  const elapsed = useElapsedTime(state.status === 'running', state.elapsedMs);

  const isReply = !!continuation && listsReplies(continuation);
  const answer = isReply
    ? replyOutput(state.output, t('refutes'))
    : state.output;
  const solvedOutput = state.status === 'error' ? '' : answer;
  const shift = nextNumber(tree, continuation?.turn) - 1;
  const output = renumbered(answer, shift);
  const { shown, counts } = useMemo(
    () =>
      sortPopeyeLines(
        popeyeLines(solvedOutput, state.moves),
        solverFen ?? fen,
        stipulation
      ),
    [solvedOutput, state.moves, fen, solverFen, stipulation]
  );
  const solutions = useMemo(
    () => renumberedLines(isReply ? refutationsFirst(shown) : shown, shift),
    [shown, isReply, shift]
  );
  const [place, setPlace] = useState(0);
  useValueChange(fen, () => setPlace(0));
  const page = Math.floor(
    Math.min(place, Math.max(solutions.length - 1, 0)) / rows
  );
  const first = page * rows;
  const arrows = useMemo(() => {
    const keys = new Map(
      solutions
        .slice(first, first + rows)
        .map(({ moves: [move] }) => [move?.text, move])
    );
    return safeLineArrows(fen, [...keys.values()])
      .slice(0, SHOWN_ARROWS)
      .map((arrow, rank) => ({ ...arrow, rank }));
  }, [fen, solutions, first, rows]);
  const busy = state.status === 'loading' || state.status === 'running';
  const status = popeyeStatus(
    state,
    isReply ? { ...counts, replies: solutions.length } : counts,
    elapsed,
    enabled
  );
  const emptyText =
    progress.state === 'finished'
      ? t('Every move of the problem has been played.')
      : progress.state === 'waiting'
        ? t('Solutions return after the reply.')
        : busy
          ? t('Searching…')
          : state.status === 'complete'
            ? t('No solutions found')
            : '—';
  const timeUsed = Math.min(100, elapsed / (seconds * 10));

  return (
    <EnginePanel
      active={active}
      rulesEnabled={rulesEnabled}
      onRulesChange={onRulesChange}
      busy={busy}
      lineCount={solutions.length > rows ? rows + 1 : rows}
      history={history}
      id={id}
      onClose={onClose}
      closing={closing}
      entering={entering}
      arrows={arrows}
      onArrows={onArrows}
      enabled={enabled}
      onEnabledChange={setEnabled}
      progress={state.status === 'running' ? timeUsed : undefined}
      score={stipulation}
      scoreLabel={t('Stipulation {stipulation}', { stipulation })}
      scoreTitle={t('Problem stipulation: {stipulation}', { stipulation })}
      name={`Popeye ${POPEYE_VERSION}`}
      shortName="Popeye"
      badge="WASM"
      status={status}
      actions={
        <>
          <DownloadAnalysisButton
            label={t('Download solutions as text')}
            extension="txt"
            type="text/plain"
            disabled={!output.trim()}
            content={() =>
              popeyeReport({
                engine: `Popeye ${POPEYE_VERSION}`,
                position: fen,
                stipulation,
                output
              })
            }
          />
          <SendToLatexButton
            fen={fen}
            flipped={flipped}
            caption={'Popeye ' + POPEYE_VERSION}
            solution={output.trim()}
            disabled={busy || solutions.length === 0}
            onNotify={onNotify}
          />
          <ThreatButton
            label={t('Include threats')}
            title={t('Include threats in solutions')}
            pressed={threats}
            onClick={() => changeSetting('threats', !threats)}
          />
        </>
      }
      settings={
        <PopeyeSettingsForm settings={settings} onChange={changeSetting} />
      }
    >
      {state.status !== 'error' && (
        <SolutionRows
          active={active}
          variant="solutions"
          onPlay={onPlay}
          label={t('Popeye solutions')}
          solutions={solutions}
          limit={rows}
          first={first}
          emptyText={emptyText}
          pieceStyle={pieceStyle}
          lightSquare={lightSquare}
          darkSquare={darkSquare}
          flipped={flipped}
        />
      )}
      <SolutionPager
        page={page}
        perPage={rows}
        total={solutions.length}
        onChange={(next) => setPlace(next * rows)}
      />
      <EngineMessage
        message={state.message}
        isError={state.status === 'error'}
      />
      {state.status === 'complete' &&
        /Partial solution/i.test(state.output) && (
          <p className={styles.notice}>
            {t('Search limited. More solutions may exist.')}
          </p>
        )}
      {counts.tries > SHOWN_TRIES && (
        <p className={styles.notice}>
          {t('Showing the first {count} tries. The download has all of them.', {
            count: SHOWN_TRIES
          })}
        </p>
      )}
      {state.status === 'error' && <RetryButton onRetry={retry} />}
    </EnginePanel>
  );
});
