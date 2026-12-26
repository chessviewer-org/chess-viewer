import { compositionStipulation } from 'problemist/popeye';
import { DEFAULT_ANALYSIS_SETTINGS, POPEYE_VERSION } from 'problemist/popeye';
import { memo, useMemo } from 'react';

import { EMPTY_ANALYSIS } from '@/lib/engines/popeye/client';
import type { PreviousMove } from '@/lib/engines/popeye/moves';
import { analysisSettings } from '@/lib/engines/popeye/settings';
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
  searchLimit,
  SHOWN_TRIES,
  sortPopeyeLines
} from '@/modules/analysis/session/popeyeLines';
import { safeLineArrows } from '@/modules/analysis/session/safeArrows';
import styles from '@/modules/analysis/styles/analysis.module.scss';

import { DownloadAnalysisButton } from './DownloadAnalysisButton';
import { EngineMessage, RetryButton } from './EngineMessages';
import { EnginePanel } from './EnginePanel';
import type { BaseAnalysisProps } from './panelProps';
import { PopeyeSettingsForm } from './PopeyeSettingsForm';
import { SendToLatexButton } from './SendToLatexButton';
import { ThreatButton } from './ThreatButton';

const PADDED_ROWS = 10;

interface Props extends BaseAnalysisProps {
  previousMove?: PreviousMove | undefined;
}

export const PopeyeAnalysisPanel = memo(function PopeyeAnalysisPanel({
  active,
  rulesEnabled,
  onRulesChange,
  history,
  onPlay,
  fen,
  previousMove,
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
  const stipulation = useMemo(() => {
    try {
      return compositionStipulation(fen);
    } catch {
      return '#2';
    }
  }, [fen]);
  const {
    seconds,
    memoryMb,
    solutions: solutionLimit,
    variations,
    threats
  } = settings;
  const searchSettings = useMemo(
    () => ({
      seconds,
      memoryMb,
      solutions: searchLimit(fen, solutionLimit),
      variations,
      threats
    }),
    [fen, seconds, memoryMb, solutionLimit, variations, threats]
  );
  const request = useMemo(
    () => ({ fen, stipulation, settings: searchSettings, previousMove }),
    [fen, stipulation, searchSettings, previousMove]
  );
  const state = useEngineSession({
    request,
    active,
    enabled,
    retry: restart,
    initial: EMPTY_ANALYSIS,
    retain: retainPopeye,
    create: createPopeyeAdapter,
    store: popeyeEvaluations,
    onNotify
  });

  const elapsed = useElapsedTime(state.status === 'running', state.elapsedMs);

  const solvedOutput = state.status === 'error' ? '' : state.output;
  const { shown: solutions, counts } = useMemo(
    () =>
      sortPopeyeLines(popeyeLines(solvedOutput, state.moves), fen, stipulation),
    [solvedOutput, state.moves, fen, stipulation]
  );
  const rows = Math.min(settings.solutions, PADDED_ROWS);
  const arrows = useMemo(
    () =>
      safeLineArrows(
        fen,
        solutions
          .slice(0, settings.solutions)
          .map((solution) => solution.moves[0])
      ),
    [fen, solutions, settings.solutions]
  );
  const busy = state.status === 'loading' || state.status === 'running';
  const status = popeyeStatus(state, counts, elapsed, enabled);
  const timeUsed = Math.min(100, elapsed / (settings.seconds * 10));

  return (
    <EnginePanel
      active={active}
      rulesEnabled={rulesEnabled}
      onRulesChange={onRulesChange}
      busy={busy}
      lineCount={rows}
      history={history}
      id={id}
      onClose={onClose}
      closing={closing}
      entering={entering}
      arrows={arrows}
      onArrows={onArrows}
      enabled={enabled}
      onEnabledChange={setEnabled}
      progress={state.status === 'loading' ? undefined : timeUsed}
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
            disabled={!state.output.trim()}
            content={() =>
              popeyeReport({
                engine: `Popeye ${POPEYE_VERSION}`,
                position: fen,
                stipulation,
                output: state.output
              })
            }
          />
          <SendToLatexButton
            fen={fen}
            flipped={flipped}
            caption={'Popeye ' + POPEYE_VERSION}
            solution={state.output.trim()}
            disabled={busy || solutions.length === 0}
            onNotify={onNotify}
          />
          <ThreatButton
            label={t('Include threats')}
            title={t('Include threats in solutions')}
            pressed={settings.threats}
            onClick={() => changeSetting('threats', !settings.threats)}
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
          emptyText={
            busy
              ? t('Searching…')
              : state.status === 'complete'
                ? t('No solutions found')
                : '—'
          }
          pieceStyle={pieceStyle}
          lightSquare={lightSquare}
          darkSquare={darkSquare}
          flipped={flipped}
        />
      )}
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
