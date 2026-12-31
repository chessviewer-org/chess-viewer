import type { AnalysisSettings } from 'problemist/popeye';

import {
  MAX_VISIBLE_SOLUTIONS,
  MEMORY_SIZES,
  SEARCH_TIMES
} from '@/lib/engines/core/limits';
import { t } from '@/lib/language/translate';
import { Checkbox } from '@/ui/Checkbox';

import { EngineSettings, RangeSetting } from './EngineSettings';

interface Props {
  settings: AnalysisSettings;
  onChange: <K extends keyof AnalysisSettings>(
    key: K,
    value: AnalysisSettings[K]
  ) => void;
}

export function PopeyeSettingsForm({ settings, onChange }: Props) {
  return (
    <EngineSettings
      searchTimes={SEARCH_TIMES}
      memorySizes={MEMORY_SIZES}
      seconds={settings.seconds}
      memoryMb={settings.memoryMb}
      onSecondsChange={(value) => onChange('seconds', value)}
      onMemoryChange={(value) => onChange('memoryMb', value)}
    >
      <RangeSetting
        label={t('Visible solutions')}
        value={settings.solutions}
        min={1}
        max={MAX_VISIBLE_SOLUTIONS}
        onChange={(value) => onChange('solutions', value)}
      />
      <Checkbox
        checked={settings.variations}
        onChange={(event) =>
          onChange('variations', event.currentTarget.checked)
        }
        label={t('Show defensive variations')}
      />
      <a
        href="/licenses/popeye/py-engl.txt"
        target="_blank"
        rel="noopener noreferrer"
      >
        {t('Popeye manual')}
      </a>
    </EngineSettings>
  );
}
