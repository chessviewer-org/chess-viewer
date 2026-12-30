import { mustAnswerCheck } from 'problemist/rules';
import { memo, useMemo } from 'react';

import { EMPTY_ANALYSIS } from '@/lib/engines/stockfish/analysisState';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS,
  modelById
} from '@/lib/engines/stockfish/settings';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { t } from '@/lib/language/translate';
import { stockfishSolution } from '@/modules/analysis/latexSolution';
import { SolutionRows } from '@/modules/analysis/preview/SolutionRows';
import { engineStatus } from '@/modules/analysis/session/engineStatus';
import { useElapsedTime } from '@/modules/analysis/session/hooks/useElapsedTime';
import { useEngineControls } from '@/modules/analysis/session/hooks/useEngineControls';
import { useEngineSession } from '@/modules/analysis/session/hooks/useEngineSession';
import { safeLineArrows } from '@/modules/analysis/session/safeArrows';
import {
  createStockfishAdapter,
  retainStockfish,
  stockfishEvaluations
} from '@/modules/analysis/session/stockfish';
import { analysisPgn } from '@/modules/analysis/tree/pgn';

import { DownloadAnalysisButton } from './DownloadAnalysisButton';
import { EngineMessage, RetryButton } from './EngineMessages';
import { EnginePanel } from './EnginePanel';
import type { BaseAnalysisProps } from './panelProps';
import { SendToLatexButton } from './SendToLatexButton';
import { StockfishSettingsForm } from './StockfishSettingsForm';
import { ThreatButton } from './ThreatButton';

type Props = BaseAnalysisProps;

export const StockfishAnalysisPanel = memo(function StockfishAnalysisPanel({
  active,
  rulesEnabled,
  onRulesChange,
  fen,
  id,
  onClose,
  closing,
  entering,
  onNotify,
  onPlay,
  history,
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
    { settings: 'stockfish-analysis-settings', enabled: 'stockfish-enabled' },
    DEFAULT_ANALYSIS_SETTINGS,
    analysisSettings
  );
  const [threatPosition, setThreatPosition] = useLocalStorage<string | null>(
    'stockfish-threat-position',
    null
  );
  const threat = threatPosition === fen;
  const inCheck = useMemo(() => {
    try {
      return mustAnswerCheck(fen);
    } catch {
      return false;
    }
  }, [fen]);
  const model = modelById(settings.model);
  const {
    model: modelKey,
    seconds: searchSeconds,
    memoryMb,
    threads,
    lines
  } = settings;
  const searchSettings = useMemo(
    () => ({
      model: modelKey,
      seconds: searchSeconds,
      memoryMb,
      threads,
      lines
    }),
    [modelKey, searchSeconds, memoryMb, threads, lines]
  );
  const request = useMemo(
    () => ({ fen, settings: searchSettings, threat }),
    [fen, searchSettings, threat]
  );
  const state = useEngineSession({
    request,
    active,
    enabled,
    retry: restart,
    initial: EMPTY_ANALYSIS,
    retain: retainStockfish,
    create: createStockfishAdapter,
    store: stockfishEvaluations,
    onNotify
  });

  const elapsed = useElapsedTime(state.status === 'running', state.elapsedMs);

  const arrows = useMemo(
    () =>
      safeLineArrows(
        fen,
        state.lines.slice(0, settings.lines).map((line) => line.moves[0]),
        threat ? 'threat' : 'hint'
      ),
    [fen, state.lines, settings.lines, threat]
  );
  const busy = state.status === 'loading' || state.status === 'running';
  const toggleEnabled = (value: boolean) => {
    if (!value) setThreatPosition(null);
    setEnabled(value);
  };
  const status = engineStatus(state, elapsed, enabled);
  const timeUsed = Math.min(100, elapsed / (settings.seconds * 10));

  return (
    <EnginePanel
      active={active}
      rulesEnabled={rulesEnabled}
      onRulesChange={onRulesChange}
      busy={busy}
      lineCount={settings.lines}
      history={history}
      evaluation={state.score}
      id={id}
      onClose={onClose}
      closing={closing}
      entering={entering}
      arrows={arrows}
      onArrows={onArrows}
      enabled={enabled}
      onEnabledChange={toggleEnabled}
      progress={
        state.status === 'loading'
          ? state.download > 0
            ? state.download * 100
            : timeUsed || undefined
          : timeUsed
      }
      score={state.score || '—'}
      scoreLabel={
        state.score
          ? t('Evaluation {score}', { score: state.score })
          : t('Evaluation unavailable')
      }
      scoreTitle={t("Evaluation from White's point of view")}
      name={model.label}
      shortName={model.label.replace('Stockfish', 'SF').replace(' Lite', '')}
      badge="WASM"
      status={threat ? t('Threat · {status}', { status }) : status}
      actions={
        <>
          <DownloadAnalysisButton
            label={t('Download analysis as PGN')}
            extension="pgn"
            type="application/x-chess-pgn"
            disabled={history.tree.nextId === 1 && state.lines.length === 0}
            content={() =>
              analysisPgn(history.tree, {
                name: model.label,
                score: state.score,
                lines: state.lines.slice(0, settings.lines)
              })
            }
          />
          <SendToLatexButton
            fen={fen}
            flipped={flipped}
            caption={model.label + (state.score ? ' · ' + state.score : '')}
            solution={stockfishSolution(
              fen,
              state.lines.slice(0, settings.lines)
            )}
            disabled={busy || threat || state.status === 'error'}
            onNotify={onNotify}
          />
          <ThreatButton
            label={t("Show the opponent's threat")}
            pressed={threat}
            disabled={!threat && inCheck}
            onClick={() => setThreatPosition(threat ? null : fen)}
          />
        </>
      }
      settings={
        <StockfishSettingsForm settings={settings} onChange={changeSetting} />
      }
    >
      <EngineMessage
        message={state.message}
        isError={state.status === 'error'}
      />
      {state.status === 'error' && <RetryButton onRetry={retry} />}
      {state.status !== 'error' && (
        <SolutionRows
          active={active}
          variant="principal"
          label={t('Stockfish lines')}
          solutions={state.lines}
          limit={settings.lines}
          emptyText={busy ? t('Searching…') : '—'}
          onPlay={onPlay}
          pieceStyle={pieceStyle}
          lightSquare={lightSquare}
          darkSquare={darkSquare}
          flipped={flipped}
        />
      )}
    </EnginePanel>
  );
});
