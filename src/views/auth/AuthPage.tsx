import { type ReactNode } from 'react';
import { useLocation } from 'wouter';

import { LogIn, UserPlus } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';

import styles from './styles/auth-page.module.scss';

const GROUPS: PageTabGroup[] = [
  {
    items: [
      { id: 'sign-in', label: 'Sign In', icon: LogIn },
      { id: 'sign-up', label: 'Sign Up', icon: UserPlus }
    ]
  }
];

interface AuthPageProps {
  children: ReactNode;
}

export function AuthPage({ children }: AuthPageProps) {
  const [pathname, navigate] = useLocation();

  return (
    <div className={styles.page}>
      <Seo {...getRouteSeo(pathname)} />
      <PageSidebarLayout
        contentLabel="Authentication"
        sidebar={
          <PageTabs
            groups={GROUPS}
            activeId={pathname === '/auth/sign-up' ? 'sign-up' : 'sign-in'}
            onSelect={(id) => navigate(`/auth/${id}`)}
            ariaLabel="Authentication sections"
          />
        }
      >
        <div className={styles.center}>
          <div className={styles.panel}>{children}</div>
        </div>
      </PageSidebarLayout>
    </div>
  );
}
