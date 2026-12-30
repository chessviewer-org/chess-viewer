import { t } from '@/lib/language/translate';
import styles from '@/views/auth/styles/password-strength-meter.module.scss';

export const MIN_PASSWORD_LENGTH = 8;

const passwordRules = () => [
  {
    label: t('At least {count} characters', { count: MIN_PASSWORD_LENGTH }),
    test: (v: string) => v.length >= MIN_PASSWORD_LENGTH
  },
  { label: t('Uppercase letter (A–Z)'), test: (v: string) => /[A-Z]/.test(v) },
  { label: t('Number (0–9)'), test: (v: string) => /[0-9]/.test(v) },
  {
    label: t('Special character (!@#…)'),
    test: (v: string) => /[^A-Za-z0-9]/.test(v)
  }
];

const LEVELS = [
  { label: 'Weak', bar: styles.barWeak, text: styles.levelWeak },
  { label: 'Fair', bar: styles.barFair, text: styles.levelFair },
  { label: 'Good', bar: styles.barGood, text: styles.levelGood },
  { label: 'Strong', bar: styles.barStrong, text: styles.levelStrong }
] as const;

interface PasswordStrengthMeterProps {
  value: string;
}

export function PasswordStrengthMeter({ value }: PasswordStrengthMeterProps) {
  if (!value) return null;

  const rules = passwordRules();
  const failedRules = rules.filter((rule) => !rule.test(value));
  const score = rules.length - failedRules.length;
  const level = LEVELS[score - 1];

  return (
    <div className={styles.meter}>
      <div
        className={styles.bars}
        role="meter"
        aria-label={t('Password strength')}
        aria-valuemin={0}
        aria-valuemax={rules.length}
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
          <span className={`${styles.level} ${level.text}`}>
            {t(level.label)}
          </span>
        )}
        {failedRules.length > 0 && (
          <span className={styles.missing}>
            {t('Missing: {rules}', {
              rules: failedRules.map((rule) => rule.label).join(' · ')
            })}
          </span>
        )}
      </div>
    </div>
  );
}
