import { type ReactNode } from 'react';
import { useLocation } from 'wouter';

import { LogIn, UserPlus } from '@/assets/icons';
import { PageSidebarLayout } from '@/components/layout/Sidebar/PageSidebarLayout';
import {
  type PageTabGroup,
  PageTabs
} from '@/components/layout/Sidebar/PageTabs';
import { getRouteSeo } from '@/shared/constants';
import { Seo } from '@/shared/ui/Seo';

import styles from './styles/auth-page.module.scss';

// Constants
const GROUPS: PageTabGroup[] = [
  {
    items: [
      { id: 'sign-in', label: 'Sign In', icon: LogIn },
      { id: 'sign-up', label: 'Sign Up', icon: UserPlus }
    ]
  }
];

const SIGN_IN_ROUTES = ['sign-in', 'mfa', 'forgot-password', 'reset-password'];

// Types
interface AuthPageProps {
  children: ReactNode;
}

export function AuthPage({ children }: AuthPageProps) {
  const [pathname, navigate] = useLocation();

  let activeId = '';
  if (SIGN_IN_ROUTES.some((route) => pathname.includes(route)))
    activeId = 'sign-in';
  else if (pathname.includes('sign-up')) activeId = 'sign-up';

  return (
    <div className={styles.page}>
      <Seo {...getRouteSeo(pathname)} />
      <PageSidebarLayout
        contentLabel="Authentication"
        sidebar={
          <PageTabs
            groups={GROUPS}
            activeId={activeId}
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
