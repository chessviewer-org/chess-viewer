import { type ReactNode } from 'react';
import { Link } from 'wouter';

import type { LucideIcon } from '@/assets/icons';
import styles from '@/pages/DocsPage/styles/docs.module.scss';

export interface DocSection {
  intro: ReactNode;
  topics: readonly { id: string; title: string; body: ReactNode }[];
}

export interface DocChapter extends DocSection {
  id: string;
  title: string;
  icon: LucideIcon;
}

export function Steps({ children }: { children: ReactNode }) {
  return <ol className={styles.steps}>{children}</ol>;
}

export function Bullets({ children }: { children: ReactNode }) {
  return <ul className={styles.bullets}>{children}</ul>;
}

export function Term({ children }: { children: ReactNode }) {
  return <strong className={styles.term}>{children}</strong>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={styles.kbd}>{children}</kbd>;
}

export function Code({ children }: { children: ReactNode }) {
  return <code className={styles.code}>{children}</code>;
}

export interface DocRow {
  id: string;
  cells: readonly ReactNode[];
}

export function DocTable({
  head,
  rows
}: {
  head: readonly string[];
  rows: readonly DocRow[];
}) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead className={styles.tableHead}>
          <tr>
            {head.map((label) => (
              <th key={label} scope="col" className={styles.headCell}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={styles.row}>
              {head.map((label, column) => (
                <td key={label} className={styles.cell}>
                  {row.cells[column]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PageLink({
  href,
  children
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={styles.strongLink}>
      {children}
    </Link>
  );
}
