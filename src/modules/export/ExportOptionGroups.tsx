import { Check } from '@/assets/icons';

import controls from './styles/export-controls.module.scss';

export type OptionFormat = 'png' | 'jpeg' | 'svg';
export type OptionPreset = 4 | 6 | 8 | 'custom';

export interface OptionGroupClasses {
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

const join = (...names: Array<string | undefined>) =>
  names.filter(Boolean).join(' ');

export function FormatGroup({
  selected,
  onToggle
}: {
  selected: readonly OptionFormat[];
  onToggle: (format: OptionFormat) => void;
}) {
  return (
    <div className={controls['group']}>
      <h3 className={controls['eyebrow']}>Format</h3>
      <div className={controls['formats']}>
        {FORMATS.map(({ value, label }) => {
          const active = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              onClick={() => onToggle(value)}
              className={controls['format']}
              aria-pressed={active}
            >
              <span className={controls['formatBox']}>
                {active && <Check className={controls['formatCheck']} />}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function QualityGroup({
  value,
  onChange,
  classes
}: {
  value: number;
  onChange: (resolution: 1 | 2 | 3 | 4) => void;
  classes: OptionGroupClasses;
}) {
  return (
    <div className={controls['group']}>
      <h3 className={controls['eyebrow']}>Quality</h3>
      <div className={classes.presets}>
        {RESOLUTIONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => onChange(r)}
            className={join(controls['preset'], classes.preset)}
            aria-pressed={value === r}
          >
            {r}×
          </button>
        ))}
      </div>
    </div>
  );
}

export function BoardSizeGroup({
  preset,
  customInput,
  error,
  onSelectPreset,
  onCustomChange,
  classes
}: {
  preset: OptionPreset;
  customInput: string;
  error: string | null;
  onSelectPreset: (preset: OptionPreset) => void;
  onCustomChange: (value: string) => void;
  classes: OptionGroupClasses;
}) {
  return (
    <div className={controls['group']}>
      <h3 className={controls['eyebrow']}>Board Size</h3>
      <div className={classes.sizePresets}>
        {BOARD_PRESETS.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => onSelectPreset(size)}
            className={join(controls['preset'], classes.preset)}
            aria-pressed={preset === size}
          >
            {size} cm
          </button>
        ))}
        <div className={controls['separator']} />
        <input
          type="number"
          inputMode="decimal"
          min={4}
          max={8}
          step={0.1}
          value={customInput}
          onFocus={() => onSelectPreset('custom')}
          onChange={(e) => onCustomChange(e.target.value)}
          onBlur={(e) => {
            const { min, max } = e.currentTarget;
            const size = Number(customInput);
            if (!customInput.trim() || !Number.isFinite(size)) return;
            const clamped = Math.min(Math.max(size, Number(min)), Number(max));
            const preset = BOARD_PRESETS.find((value) => value === clamped);
            if (preset) onSelectPreset(preset);
            else if (clamped !== size) onCustomChange(String(clamped));
          }}
          placeholder="cm"
          aria-label="Custom board size in centimetres (4 to 8)"
          aria-invalid={error ? true : undefined}
          className={join(controls['sizeInput'], classes.customSize)}
          data-active={preset === 'custom' || undefined}
        />
      </div>
      {error && <p className={controls['error']}>{error}</p>}
    </div>
  );
}
