import { memo, type ReactNode } from 'react';

import { classNames } from '@/ui/classNames';

import fieldStyles from './styles/fields.module.scss';
import styles from './styles/section.module.scss';

interface SectionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string | undefined;
  children: ReactNode;
}

export const Section = memo(function Section({
  title,
  description,
  icon,
  actions,
  className = '',
  children
}: SectionProps) {
  return (
    <section className={classNames(styles.section, className)}>
      <header className={styles.header}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <div className={styles.heading}>
          <h2 className={styles.title}>{title}</h2>
          {description && <p className={fieldStyles.hint}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </section>
  );
});
