import {
  DEFAULT_DARK_SQUARE,
  DEFAULT_LIGHT_SQUARE,
  hexToRgb,
  rgbToHex,
  sanitizeHexColor
} from 'problemist';
import { type SyntheticEvent, useCallback, useMemo, useState } from 'react';

import { hsvToRgb, rgbToHsv } from '@/lib/color/hsv';
import { t } from '@/lib/language/translate';
import { focusOnMount } from '@/lib/utils/focusOnMount';
import { plainText } from '@/lib/utils/plainText';
import styles from '@/modules/appearance/ColorPicker/styles/color-picker.module.scss';

import { SaturationField } from './SaturationField';

const MAX_NAME_LEN = 10;
const HEX_COLOR = /^#?([\da-f]{6})$/i;

interface PickedColor {
  h: number;
  s: number;
  v: number;
  hex: string;
}

interface ColorPickerPanelProps {
  mode: 'live' | 'save';
  initial: { name: string; light: string; dark: string };
  onLiveChange?: (light: string, dark: string) => void;
  onSave?: (name: string, light: string, dark: string) => void;
  error?: string;
}

export function ColorPickerPanel({
  mode,
  initial,
  onLiveChange,
  onSave,
  error = ''
}: ColorPickerPanelProps) {
  const [name, setName] = useState(initial.name);
  const [light, setLight] = useState(initial.light);
  const [dark, setDark] = useState(initial.dark);
  const [active, setActive] = useState<'light' | 'dark'>('light');

  const [hexDraft, setHexDraft] = useState<string | null>(null);

  const selectedHex = active === 'light' ? light : dark;

  const setSelected = useCallback(
    (hex: string) => {
      const nextLight = active === 'light' ? hex : light;
      const nextDark = active === 'dark' ? hex : dark;
      if (active === 'light') setLight(hex);
      else setDark(hex);
      onLiveChange?.(nextLight, nextDark);
    },
    [active, light, dark, onLiveChange]
  );

  const [picked, setPicked] = useState<PickedColor | null>(null);
  const hsv = useMemo(() => {
    if (picked?.hex === selectedHex) return picked;
    const rgb = hexToRgb(selectedHex);
    return rgbToHsv(rgb.r, rgb.g, rgb.b);
  }, [picked, selectedHex]);

  const pick = useCallback(
    (h: number, s: number, v: number) => {
      const { r, g, b } = hsvToRgb(h, s, v);
      const hex = rgbToHex(r, g, b);
      setPicked({ h, s, v, hex });
      setSelected(hex);
    },
    [setSelected]
  );

  const handleHue = useCallback(
    (hue: number) => pick(hue / 360, hsv.s, hsv.v),
    [hsv.s, hsv.v, pick]
  );

  const handleSv = useCallback(
    (s: number, v: number) => pick(hsv.h, s, v),
    [hsv.h, pick]
  );

  const handleHex = (text: string) => {
    setHexDraft(text);
    const digits = HEX_COLOR.exec(text.trim())?.[1];
    if (digits) setSelected(`#${digits.toLowerCase()}`);
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    onSave?.(
      plainText(name, MAX_NAME_LEN),
      sanitizeHexColor(light, DEFAULT_LIGHT_SQUARE),
      sanitizeHexColor(dark, DEFAULT_DARK_SQUARE)
    );
  };

  const fieldClass =
    mode === 'live' ? styles.saturationFieldLive : styles.saturationFieldSave;

  return (
    <form
      onSubmit={handleSubmit}
      autoComplete="off"
      className={styles.panelContainer}
    >
      <div className={styles.squareGrid}>
        {(['light', 'dark'] as const).map((side) => {
          const hex = side === 'light' ? light : dark;
          const label = side === 'light' ? t('Light square') : t('Dark square');
          return (
            <button
              key={side}
              ref={mode === 'save' && side === 'light' ? focusOnMount : null}
              type="button"
              aria-label={`${label} ${hex}`}
              aria-pressed={active === side}
              onClick={() => {
                setActive(side);
                setHexDraft(null);
              }}
              className={`${styles.squareBtn} ${
                active === side
                  ? styles.squareBtnActive
                  : styles.squareBtnInactive
              }`}
            >
              <span
                className={styles.squareColorPreview}
                style={{ backgroundColor: hex }}
              />
              <span className={styles.squareInfo}>
                <span className={styles.squareLabel}>{label}</span>
                <span className={styles.squareHex}>{hex}</span>
              </span>
            </button>
          );
        })}
      </div>

      <SaturationField
        hue={hsv.h}
        s={hsv.s}
        v={hsv.v}
        onChange={handleSv}
        className={fieldClass}
      />

      <div className={styles.toneRow}>
        <div className={styles.hueContainer}>
          <span className={styles.sectionHeading}>{t('Hue')}</span>
          <input
            type="range"
            dir="ltr"
            min={0}
            max={360}
            value={Math.round(hsv.h * 360)}
            onChange={(e) => handleHue(Number(e.target.value))}
            className={styles.hueInput}
            style={{
              background: `linear-gradient(to right,
              hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),
              hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),
              hsl(360,100%,50%))`
            }}
            aria-label={t('Hue')}
          />
        </div>
        <label className={styles.hexContainer}>
          <span className={styles.sectionHeading}>{t('Hex')}</span>
          <input
            value={hexDraft ?? selectedHex}
            maxLength={7}
            spellCheck="false"
            onChange={(e) => handleHex(e.target.value)}
            onBlur={() => setHexDraft(null)}
            aria-label={t('Hex colour')}
            className={styles.hexInput}
          />
        </label>
      </div>

      {mode === 'save' && (
        <div className={styles.saveContainer}>
          <input
            id="board-theme-name"
            value={name}
            maxLength={MAX_NAME_LEN}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('Name (optional)')}
            aria-label={t('Theme name')}
            className={styles.saveInput}
          />
          <button type="submit" className={styles.saveBtn}>
            {t('Save')}
          </button>
        </div>
      )}
      {mode === 'save' && error && (
        <p role="alert" className={styles.saveError}>
          {error}
        </p>
      )}
    </form>
  );
}
