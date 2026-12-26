import { type ReactNode, useId } from 'react';

import { t, tCount } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  display?: string;
  valueText?: string;
  disabled?: boolean;
  title?: string | undefined;
  onChange: (value: number) => void;
}

export function RangeSetting({
  label,
  value,
  min,
  max,
  display = String(value),
  valueText,
  disabled = false,
  title,
  onChange
}: RangeProps) {
  const inputId = useId();
  return (
    <label className={styles.setting} htmlFor={inputId} title={title}>
      <span>{label}</span>
      <input
        id={inputId}
        type="range"
        dir="ltr"
        min={min}
        max={max}
        value={value}
        aria-valuetext={valueText}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      <output>{display}</output>
    </label>
  );
}

interface Props {
  searchTimes: readonly number[];
  memorySizes: readonly number[];
  seconds: number;
  memoryMb: number;
  onSecondsChange: (seconds: number) => void;
  onMemoryChange: (memoryMb: number) => void;
  header?: ReactNode;
  children?: ReactNode;
}

export function EngineSettings({
  searchTimes,
  memorySizes,
  seconds,
  memoryMb,
  onSecondsChange,
  onMemoryChange,
  header,
  children
}: Props) {
  return (
    <>
      {header}
      <RangeSetting
        label={t('Time')}
        value={searchTimes.findIndex((n) => n === seconds)}
        min={0}
        max={searchTimes.length - 1}
        display={`${seconds} s`}
        valueText={tCount('{count} second', '{count} seconds', seconds)}
        onChange={(index) => onSecondsChange(searchTimes[index]!)}
      />
      <RangeSetting
        label={t('Hash')}
        value={memorySizes.findIndex((n) => n === memoryMb)}
        min={0}
        max={memorySizes.length - 1}
        display={`${memoryMb} MB`}
        valueText={t('{count} megabytes', { count: memoryMb })}
        onChange={(index) => onMemoryChange(memorySizes[index]!)}
      />
      {children}
    </>
  );
}
