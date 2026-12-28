import { memo, useMemo } from 'react';

import {
  Database,
  LayoutGrid,
  Palette,
  ShieldCheck,
  User
} from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { useVisited } from '@/lib/hooks/useVisited';
import { t } from '@/lib/language/translate';
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { usePageTab } from '@/ui/layout/Sidebar/hooks/usePageTab';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';
import { AccountSection } from '@/views/settings/components/AccountSection';
import { AppearanceSection } from '@/views/settings/components/AppearanceSection';
import { BoardSection } from '@/views/settings/components/BoardSection';
import { DataManagement } from '@/views/settings/components/DataManagement';
import { SecuritySection } from '@/views/settings/components/SecuritySection';
import styles from '@/views/settings/styles/settings-page.module.scss';

import { SettingsHeading } from './components/SettingsParts';

const getSettingsGroups = (isAuthenticated: boolean): PageTabGroup[] => [
  {
    label: t('Profile'),
    items: [
      { id: 'profile', label: t('Account'), icon: User },
      {
        id: 'appearance',
        label: t('Appearance & Accessibility'),
        icon: Palette
      },
      { id: 'board', label: t('Board Style'), icon: LayoutGrid }
    ]
  },
  {
    label: t('Access'),
    items: isAuthenticated
      ? [
          { id: 'security', label: t('Security'), icon: ShieldCheck },
          { id: 'data', label: t('Data Management'), icon: Database }
        ]
      : [{ id: 'data', label: t('Data Management'), icon: Database }]
  }
];

const SettingsPage = memo(function SettingsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const groups = useMemo(
    () => getSettingsGroups(isAuthenticated),
    [isAuthenticated]
  );
  const { activeTab, selectTab } = usePageTab(groups, 'profile', {
    pending: authLoading
  });
  const visited = useVisited(activeTab);

  return (
    <div className={styles.page}>
      <Seo {...getRouteSeo('/settings')} />
      <h1 className="sr-only">{t('Settings')}</h1>
      <PageSidebarLayout
        stableSidebar
        contentLabel={t('Settings')}
        sidebar={
          <PageTabs
            groups={groups}
            activeId={activeTab}
            onSelect={selectTab}
            ariaLabel={t('Settings sections')}
          />
        }
      >
        {activeTab === 'profile' && <AccountSection />}
        {activeTab === 'appearance' && <AppearanceSection />}
        {activeTab === 'board' && <BoardSection />}
        {visited('security') && (
          <div hidden={activeTab !== 'security'}>
            <SecuritySection />
          </div>
        )}
        {activeTab === 'data' && (
          <div className={styles.dataTab}>
            <SettingsHeading icon={Database} title={t('Data Management')} />
            <DataManagement />
          </div>
        )}
      </PageSidebarLayout>
    </div>
  );
});

SettingsPage.displayName = 'SettingsPage';
export default SettingsPage;
