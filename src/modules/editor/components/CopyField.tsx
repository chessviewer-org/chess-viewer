import { type ReactNode, useId } from 'react';

import { Check, Copy } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/editor/styles/share-dialog.module.scss';
import { classNames } from '@/ui/classNames';
import fieldStyles from '@/ui/form/styles/fields.module.scss';
import uiStyles from '@/ui/styles/ui.module.scss';

const VISIBLE_END = 16;

interface CopyFieldProps {
  label: string;
  hint: string;
  value: string;
  action: string;
  copied: boolean;
  onCopy: () => void;
  children?: ReactNode;
}

export function CopyField({
  label,
  hint,
  value,
  action,
  copied,
  onCopy,
  children
}: CopyFieldProps) {
  const id = useId();
  const Icon = copied ? Check : Copy;
  const name = copied ? t('Copied') : action;
  return (
    <div className={fieldStyles.field}>
      <span id={id} className={fieldStyles.label}>
        {label}
      </span>
      {children}
      <div role="group" aria-labelledby={id} className={styles.copyRow}>
        <code dir="ltr" className={styles.value}>
          <span className={styles.start}>{value.slice(0, -VISIBLE_END)}</span>
          <span className={styles.end}>{value.slice(-VISIBLE_END)}</span>
        </code>
        <button
          type="button"
          onClick={onCopy}
          title={name}
          aria-label={name}
          className={classNames(
            uiStyles.btnSecondary,
            styles.copyButton,
            copied && styles.copied
          )}
        >
          <Icon className={styles.icon} aria-hidden="true" />
        </button>
      </div>
      <p className={fieldStyles.hint}>{hint}</p>
    </div>
  );
}
