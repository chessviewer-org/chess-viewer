import { memo } from 'react';

import { Check, Copy } from '@/assets/icons';
import { useCopyToClipboard } from '@/shared/hooks/useDOM';

import styles from './styles/export-card.module.scss';

export const CommandLine = memo(function CommandLine({
  label,
  command
}: {
  label: string;
  command: string;
}) {
  const [copied, copy] = useCopyToClipboard();
  return (
    <div className={styles.commandLine}>
      <span className={styles.commandLabel}>{label}</span>
      <div className={styles.commandRow}>
        <code className={styles.commandCode}>{command}</code>
        <button
          type="button"
          onClick={() => copy(command)}
          aria-label={`Copy the ${label.toLowerCase()} command`}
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
