import { Check } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { classNames } from '@/ui/classNames';

import controls from './styles/export-controls.module.scss';

type OptionFormat = 'png' | 'jpeg' | 'svg';
type OptionPreset = 4 | 6 | 8 | 'custom';

interface OptionGroupClasses {
  presets?: string | undefined;
  sizePresets?: string | undefined;
  preset?: string | undefined;
  customSize?: string | undefined;
}

const FORMATS: { value: OptionFormat; label: string }[] = [
  { value: 'jpeg', label: 'JPEG' },
  { value: 'png', label: 'PNG' },
  { value: 'svg', label: 'SVG' }
];
const RESOLUTIONS = [1, 2, 3, 4] as const;
const BOARD_PRESETS = [4, 6, 8] as const;
const MIN_BOARD_SIZE = 4;
const MAX_BOARD_SIZE = 8;

interface FormatGroupProps {
  selected: readonly OptionFormat[];
  onToggle: (format: OptionFormat) => void;
}

export function FormatGroup({ selected, onToggle }: FormatGroupProps) {
  return (
    <div className={controls.group}>
      <h3 className={controls.eyebrow}>{t('Format')}</h3>
      <div className={controls.formats}>
        {FORMATS.map(({ value, label }) => {
          const active = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              onClick={() => onToggle(value)}
              className={controls.format}
              aria-pressed={active}
            >
              <span className={controls.formatBox}>
                {active && <Check className={controls.formatCheck} />}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface QualityGroupProps {
  value: number;
  onChange: (resolution: 1 | 2 | 3 | 4) => void;
  classes: OptionGroupClasses;
}

export function QualityGroup({ value, onChange, classes }: QualityGroupProps) {
  return (
    <div className={controls.group}>
      <h3 className={controls.eyebrow}>{t('Quality')}</h3>
      <div className={classes.presets}>
        {RESOLUTIONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onChange(r)}
            className={classNames(controls.preset, classes.preset)}
            aria-pressed={value === r}
          >
            <bdi dir="ltr">{r}×</bdi>
          </button>
        ))}
      </div>
    </div>
  );
}

interface BoardSizeGroupProps {
  preset: OptionPreset;
  customInput: string;
  error: string | null;
  onSelectPreset: (preset: OptionPreset) => void;
  onCustomChange: (value: string) => void;
  classes: OptionGroupClasses;
}

export function BoardSizeGroup({
  preset,
  customInput,
  error,
  onSelectPreset,
  onCustomChange,
  classes
}: BoardSizeGroupProps) {
  return (
    <div className={controls.group}>
      <h3 className={controls.eyebrow}>{t('Board Size')}</h3>
      <div className={classes.sizePresets}>
        {BOARD_PRESETS.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => onSelectPreset(size)}
            className={classNames(controls.preset, classes.preset)}
            aria-pressed={preset === size}
          >
            {t('{size} cm', { size })}
          </button>
        ))}
        <div className={controls.separator} />
        <input
          type="number"
          inputMode="decimal"
          min={MIN_BOARD_SIZE}
          max={MAX_BOARD_SIZE}
          step={0.1}
          value={customInput}
          onFocus={() => onSelectPreset('custom')}
          onChange={(e) => onCustomChange(e.target.value)}
          onBlur={() => {
            const size = Number(customInput);
            if (!customInput.trim() || !Number.isFinite(size)) return;
            const clamped = Math.min(
              Math.max(size, MIN_BOARD_SIZE),
              MAX_BOARD_SIZE
            );
            const preset = BOARD_PRESETS.find((value) => value === clamped);
            if (preset) onSelectPreset(preset);
          }}
          placeholder="cm"
          aria-label={t('Custom board size in centimetres (4 to 8)')}
          aria-invalid={error ? true : undefined}
          className={classNames(controls.sizeInput, classes.customSize)}
          data-active={preset === 'custom' || undefined}
        />
      </div>
      {error && <p className={controls.error}>{error}</p>}
    </div>
  );
}
