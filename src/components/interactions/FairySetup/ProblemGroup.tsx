import type { ReactNode } from 'react';

import fields from '@/shared/ui/form/styles/fields.module.scss';

import styles from './styles/fairy-problem.module.scss';

interface Props {
  id: string;
  label: string;
  hint: string;
  error: string | null;
  aside?: ReactNode;
  children: (describedBy: string) => ReactNode;
}

export function ProblemGroup({
  id,
  label,
  hint,
  error,
  aside,
  children
}: Props) {
  const hintId = `${id}-hint`;
  return (
    <div className={styles.group}>
      <label className={`${fields.label} ${styles.groupLabel}`} htmlFor={id}>
        {label}
      </label>
      <div className={styles.groupBody}>
        <div className={styles.groupControl}>
          {children(hintId)}
          {aside}
        </div>
        <p
          id={hintId}
          className={error ? fields.error : fields.hint}
          role={error ? 'alert' : undefined}
        >
          {error ?? hint}
        </p>
      </div>
    </div>
  );
}
