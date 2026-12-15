import type { ButtonHTMLAttributes, ReactNode } from 'react';

import styles from './styles/page-header.module.scss';

interface PageHeaderProps {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headingRow}>
        <h1 className={styles.title}>{title}</h1>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      <p className={styles.description}>{description}</p>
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
}

export function PageAction({
  icon,
  label,
  danger,
  type = 'button',
  ...props
}: PageActionProps) {
  return (
    <button
      type={type}
      className={styles.action}
      data-danger={danger || undefined}
      aria-label={props['aria-label'] ?? label}
      {...props}
    >
      {icon}
      <span className={styles.label}>{label}</span>
    </button>
  );
}
