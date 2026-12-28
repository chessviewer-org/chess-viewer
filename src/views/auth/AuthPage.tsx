import { type ReactNode } from 'react';

import { LogIn, UserPlus } from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { t } from '@/lib/language/translate';
import { useNavigate, usePath } from '@/lib/routing/hooks/useRouting';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';

import styles from './styles/auth-page.module.scss';

const pageGroups = (): PageTabGroup[] => [
  {
    items: [
      { id: 'sign-in', label: t('Sign In'), icon: LogIn },
      { id: 'sign-up', label: t('Sign Up'), icon: UserPlus }
    ]
  }
];

interface AuthPageProps {
  children: ReactNode;
}

export function AuthPage({ children }: AuthPageProps) {
  const pathname = usePath();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <Seo {...getRouteSeo(pathname)} />
      <PageSidebarLayout
        contentLabel={t('Authentication')}
        sidebar={
          <PageTabs
            groups={pageGroups()}
            activeId={pathname === '/auth/sign-up' ? 'sign-up' : 'sign-in'}
            onSelect={(id) => navigate(`/auth/${id}`)}
            ariaLabel={t('Authentication sections')}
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
