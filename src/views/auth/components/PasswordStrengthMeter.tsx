import { useMemo } from 'react';

import styles from '@/views/auth/styles/password-strength-meter.module.scss';

export const MIN_PASSWORD_LENGTH = 8;

const RULES = [
  {
    label: `At least ${MIN_PASSWORD_LENGTH} characters`,
    test: (v: string) => v.length >= MIN_PASSWORD_LENGTH
  },
  { label: 'Uppercase letter (A–Z)', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Number (0–9)', test: (v: string) => /[0-9]/.test(v) },
  {
    label: 'Special character (!@#…)',
    test: (v: string) => /[^A-Za-z0-9]/.test(v)
  }
];

const LEVELS = [
  { label: 'Weak', bar: styles.barWeak, text: styles.levelWeak },
  { label: 'Fair', bar: styles.barFair, text: styles.levelFair },
  { label: 'Good', bar: styles.barGood, text: styles.levelGood },
  { label: 'Strong', bar: styles.barStrong, text: styles.levelStrong }
] as const;

export function PasswordStrengthMeter({ value }: { value: string }) {
  const failedRules = useMemo(
    () => RULES.filter((rule) => !rule.test(value)),
    [value]
  );
  if (!value) return null;

  const score = RULES.length - failedRules.length;
  const level = LEVELS[score - 1];

  return (
    <div className={styles.meter}>
      <div
        className={styles.bars}
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={RULES.length}
        aria-valuenow={score}
      >
        {LEVELS.map(({ label }, i) => (
          <span
            key={label}
            className={`${styles.bar} ${
              i < score && level ? level.bar : styles.barEmpty
            }`}
          />
        ))}
      </div>

      <div className={styles.summary}>
        {level && (
          <span className={`${styles.level} ${level.text}`}>{level.label}</span>
        )}
        {failedRules.length > 0 && (
          <span className={styles.missing}>
            Missing: {failedRules.map((r) => r.label).join(' · ')}
          </span>
        )}
      </div>
    </div>
  );
}
