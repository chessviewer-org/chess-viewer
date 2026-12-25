import { memo, type ReactNode } from 'react';

import styles from './styles/page-sidebar-layout.module.scss';

interface PageSidebarLayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
  contentLabel: string;
  stableSidebar?: boolean;
}

const PageSidebarLayout = memo(function PageSidebarLayout({
  sidebar,
  children,
  contentLabel,
  stableSidebar
}: PageSidebarLayoutProps) {
  return (
    <div
      className={`page-container ${styles.layout}`}
      data-stable-sidebar={stableSidebar || undefined}
    >
      <div className={styles.aside}>{sidebar}</div>
      <div role="region" aria-label={contentLabel} className={styles.content}>
        {children}
      </div>
    </div>
  );
});

PageSidebarLayout.displayName = 'PageSidebarLayout';

export { PageSidebarLayout };
