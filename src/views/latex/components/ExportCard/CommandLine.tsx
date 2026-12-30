import { memo } from 'react';

import { Check, Copy } from '@/assets/icons';
import { useCopyToClipboard } from '@/lib/hooks/useDom';
import { t } from '@/lib/language/translate';

import styles from './styles/export-card.module.scss';

interface CommandLineProps {
  label: string;
  command: string;
}

export const CommandLine = memo(function CommandLine({
  label,
  command
}: CommandLineProps) {
  const [copied, copy] = useCopyToClipboard();
  return (
    <div className={styles.commandLine}>
      <span className={styles.commandLabel}>{label}</span>
      <div className={styles.commandRow}>
        <code className={styles.commandCode}>{command}</code>
        <button
          type="button"
          onClick={() => copy(command)}
          aria-label={t('Copy the {name} command', {
            name: label.toLowerCase()
          })}
          className={styles.commandCopy}
        >
          {copied ? (
            <Check className={styles.copiedIcon} aria-hidden="true" />
          ) : (
            <Copy className={styles.icon} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
});
