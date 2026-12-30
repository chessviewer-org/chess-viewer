import { type ReactNode, useState } from 'react';

import { ChevronDown, type LucideIcon } from '@/assets/icons';
import { classNames } from '@/ui/classNames';

import styles from './styles/section-parts.module.scss';

interface SectionHeadingProps {
  icon: LucideIcon;
  title: string;
}

export function SectionHeading({ icon: Icon, title }: SectionHeadingProps) {
  return (
    <h2 className={styles.heading}>
      <Icon className={styles.headingIcon} aria-hidden="true" />
      {title}
    </h2>
  );
}

interface LeadProps {
  children: ReactNode;
}

export function Lead({ children }: LeadProps) {
  return <p className={styles.lead}>{children}</p>;
}

interface InfoCardProps {
  title: string;
  children: ReactNode;
}

export function InfoCard({ title, children }: InfoCardProps) {
  return (
    <section className={styles.infoCard}>
      <h3 className={styles.infoCardTitle}>{title}</h3>
      <div className={styles.infoCardBody}>{children}</div>
    </section>
  );
}

interface FactRowProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}

export function FactRow({ icon: Icon, label, value }: FactRowProps) {
  return (
    <div className={styles.factRow}>
      <span className={styles.factLabel}>
        <Icon className={styles.factIcon} aria-hidden="true" />
        {label}
      </span>
      <span className={styles.factValue}>{value}</span>
    </div>
  );
}

interface FactListProps {
  children: ReactNode;
}

export function FactList({ children }: FactListProps) {
  return <section className={styles.factList}>{children}</section>;
}

interface ExternalLinkButtonProps {
  href: string;
  icon: LucideIcon;
  children: ReactNode;
  variant?: 'primary' | 'neutral';
  className?: string;
}

export function ExternalLinkButton({
  href,
  icon: Icon,
  children,
  variant = 'neutral',
  className = ''
}: ExternalLinkButtonProps) {
  const variantClass =
    variant === 'primary' ? styles.btnPrimary : styles.btnNeutral;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={classNames(styles.btn, variantClass, className)}
    >
      <Icon className={styles.btnIcon} aria-hidden="true" />
      {children}
    </a>
  );
}

interface MailButtonProps {
  email: string;
  subject?: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}

export function MailButton({
  email,
  subject,
  icon: Icon,
  children,
  className = ''
}: MailButtonProps) {
  const href = subject
    ? `mailto:${email}?subject=${encodeURIComponent(subject)}`
    : `mailto:${email}`;
  return (
    <a
      href={href}
      className={classNames(styles.btn, styles.btnNeutral, className)}
    >
      <Icon className={styles.btnIcon} aria-hidden="true" />
      {children}
    </a>
  );
}

interface FAQItemProps {
  q: string;
  a: ReactNode;
}

export function FAQItem({ q, a }: FAQItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className={styles.faqItem}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={styles.faqButton}
        aria-expanded={isOpen}
      >
        <span className={styles.faqText}>{q}</span>
        <ChevronDown
          className={classNames(styles.faqIcon, isOpen && styles.faqIconOpen)}
        />
      </button>
      {isOpen && (
        <div className={styles.faqBody}>
          <div className={styles.faqBodyText}>{a}</div>
        </div>
      )}
    </div>
  );
}
