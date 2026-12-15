import { memo, useMemo } from 'react';

import { SolutionRows } from '@/components/interactions/Analysis/preview/SolutionRows';
import { popeyeStatus } from '@/components/interactions/Analysis/session/engineStatus';
import { useElapsedTime } from '@/components/interactions/Analysis/session/hooks/useElapsedTime';
import { useEngineControls } from '@/components/interactions/Analysis/session/hooks/useEngineControls';
import { useEngineSession } from '@/components/interactions/Analysis/session/hooks/useEngineSession';
import {
  createPopeyeAdapter,
  popeyeEvaluations,
  popeyeReport,
  retainPopeye
} from '@/components/interactions/Analysis/session/popeye';
import { safeLineArrows } from '@/components/interactions/Analysis/session/safeArrows';
import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import { EMPTY_ANALYSIS } from '@/engines/popeye/client';
import { compositionStipulation } from '@/engines/popeye/input';
import type { PreviousMove } from '@/engines/popeye/moves';
import { solutionLines } from '@/engines/popeye/output';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS,
  POPEYE_VERSION
} from '@/engines/popeye/settings';

import { DownloadAnalysisButton } from './DownloadAnalysisButton';
import { EngineMessage, RetryButton } from './EngineMessages';
import { EnginePanel } from './EnginePanel';
import type { BaseAnalysisProps } from './panelProps';
import { PopeyeSettingsForm } from './PopeyeSettingsForm';
import { SendToLatexButton } from './SendToLatexButton';
import { ThreatButton } from './ThreatButton';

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
      solutions: solutionLimit,
      variations,
      threats
    }),
    [seconds, memoryMb, solutionLimit, variations, threats]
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

  const solutions = useMemo(
    () => solutionLines(state.output, state.moves),
    [state.output, state.moves]
  );
  const arrows = useMemo(
    () =>
      safeLineArrows(
        fen,
        solutions
          .slice(0, settings.solutions)
          .map((solution) => solution.moves[0]?.board)
      ),
    [fen, solutions, settings.solutions]
  );
  const busy = state.status === 'loading' || state.status === 'running';
  const status = popeyeStatus(state, solutions.length, elapsed, enabled);
  const timeUsed = Math.min(100, elapsed / (settings.seconds * 10));

  return (
    <EnginePanel
      active={active}
      rulesEnabled={rulesEnabled}
      onRulesChange={onRulesChange}
      busy={busy}
      lineCount={settings.solutions}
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
      scoreLabel={`Stipulation ${stipulation}`}
      scoreTitle={`Problem stipulation: ${stipulation}`}
      name={`Popeye ${POPEYE_VERSION}`}
      shortName="Popeye"
      badge="WASM"
      status={status}
      actions={
        <>
          <DownloadAnalysisButton
            label="Download solutions as text"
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
            disabled={
              busy || state.status === 'error' || solutions.length === 0
            }
            onNotify={onNotify}
          />
          <ThreatButton
            label="Include threats"
            title="Include threats in solutions"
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
          label="Popeye solutions"
          solutions={solutions}
          limit={settings.solutions}
          emptyText={
            busy
              ? 'Searching…'
              : state.status === 'complete'
                ? 'No solutions found'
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
            Search limited. More solutions may exist.
          </p>
        )}
      {state.status === 'error' && <RetryButton onRetry={retry} />}
    </EnginePanel>
  );
});
