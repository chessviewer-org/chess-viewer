import type { ButtonHTMLAttributes, ReactNode } from 'react';

import styles from './styles/page-header.module.scss';

interface PageHeaderProps {
  title: string;
  tabs?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, tabs, actions }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headingRow} data-tabbed={!!tabs}>
        <h1 className={styles.title}>{title}</h1>
        {tabs && <div className={styles.sections}>{tabs}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}

interface PageActionProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type'
> {
  type?: 'button' | 'submit';
  icon: ReactNode;
  label: string;
  danger?: boolean;
  compact?: boolean;
}

export function PageAction({
  icon,
  label,
  danger,
  compact,
  type = 'button',
  ...props
}: PageActionProps) {
  return (
    <button
      type={type}
      className={styles.action}
      data-danger={danger || undefined}
      aria-label={label}
      title={compact ? label : undefined}
      {...props}
    >
      {icon}
      {!compact && <span className={styles.label}>{label}</span>}
    </button>
  );
}
