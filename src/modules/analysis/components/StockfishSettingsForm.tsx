import { SEARCH_TIMES } from '@/lib/engines/core/limits';
import {
  type AnalysisSettings,
  HASH_SIZES,
  MAX_LINES,
  maxThreads,
  MODELS,
  threadedEngine
} from '@/lib/engines/stockfish/settings';
import { t } from '@/lib/language/translate';
import { CustomSelect } from '@/ui/CustomSelect';

import { EngineSettings, RangeSetting } from './EngineSettings';

interface Props {
  settings: AnalysisSettings;
  onChange: <K extends keyof AnalysisSettings>(
    key: K,
    value: AnalysisSettings[K]
  ) => void;
}

export function StockfishSettingsForm({ settings, onChange }: Props) {
  const threaded = threadedEngine();
  return (
    <EngineSettings
      searchTimes={SEARCH_TIMES}
      memorySizes={HASH_SIZES}
      header={
        <CustomSelect
          label={t('Engine')}
          value={settings.model}
          options={MODELS.map((entry) => ({
            value: entry.id,
            label: `${entry.label} · ${entry.detail}`
          }))}
          onChange={(value) => onChange('model', value)}
        />
      }
      seconds={settings.seconds}
      memoryMb={settings.memoryMb}
      onSecondsChange={(value) => onChange('seconds', value)}
      onMemoryChange={(value) => onChange('memoryMb', value)}
    >
      <RangeSetting
        label={t('Threads')}
        value={threaded ? settings.threads : 1}
        min={1}
        max={Math.max(2, maxThreads())}
        disabled={!threaded}
        title={
          threaded
            ? undefined
            : t(
                'Multi-threading needs a cross-origin isolated page. Reload the page or restart the dev server.'
              )
        }
        onChange={(value) => onChange('threads', value)}
      />
      <RangeSetting
        label={t('Lines')}
        value={settings.lines}
        min={1}
        max={MAX_LINES}
        onChange={(value) => onChange('lines', value)}
      />
    </EngineSettings>
  );
}
