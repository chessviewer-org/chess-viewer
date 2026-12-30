import { rgbToHex } from 'problemist';
import { useCallback, useRef } from 'react';

import { hsvToRgb } from '@/lib/color/hsv';
import { t } from '@/lib/language/translate';
import styles from '@/modules/appearance/ColorPicker/styles/saturation-field.module.scss';

interface SaturationFieldProps {
  hue: number;
  s: number;
  v: number;
  onChange: (s: number, v: number) => void;
  className: string | undefined;
}

export function SaturationField({
  hue,
  s,
  v,
  onChange,
  className
}: SaturationFieldProps) {
  const ref = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const pick = useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ns = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const nv =
        1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      onChange(ns, nv);
    },
    [onChange]
  );

  const hueRgb = hsvToRgb(hue, 1, 1);
  const hueHex = rgbToHex(hueRgb.r, hueRgb.g, hueRgb.b);

  return (
    <div
      ref={ref}
      role="slider"
      dir="ltr"
      aria-label={t('Saturation and brightness')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(s * 100)}
      aria-valuetext={t('Saturation {saturation}%, brightness {brightness}%', {
        saturation: Math.round(s * 100),
        brightness: Math.round(v * 100)
      })}
      tabIndex={0}
      className={`${styles.field} ${className}`}
      style={{
        backgroundColor: hueHex,
        backgroundImage:
          'linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0))'
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current) pick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        draggingRef.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onKeyDown={(e) => {
        const step = 0.04;
        if (e.key === 'ArrowLeft') onChange(Math.max(0, s - step), v);
        else if (e.key === 'ArrowRight') onChange(Math.min(1, s + step), v);
        else if (e.key === 'ArrowUp') onChange(s, Math.min(1, v + step));
        else if (e.key === 'ArrowDown') onChange(s, Math.max(0, v - step));
        else return;
        e.preventDefault();
      }}
    >
      <span
        className={styles.thumb}
        style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%` }}
      />
    </div>
  );
}
