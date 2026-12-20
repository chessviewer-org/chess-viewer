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
import { useAuth } from '@/modules/auth/core/hooks/useAuth';
import { usePageTab } from '@/ui/layout/Sidebar/hooks/usePageTab';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';
import styles from '@/views/settings/styles/settings-page.module.scss';

import {
  AccountSection,
  AppearanceSection,
  BoardSection,
  DataManagement,
  SecuritySection
} from './components';
import { SettingsHeading } from './components/SettingsParts';

const getSettingsGroups = (isAuthenticated: boolean): PageTabGroup[] => [
  {
    label: 'Profile',
    items: [
      { id: 'profile', label: 'Account', icon: User },
      { id: 'appearance', label: 'Appearance & Accessibility', icon: Palette },
      { id: 'board', label: 'Board Style', icon: LayoutGrid }
    ]
  },
  {
    label: 'Access',
    items: isAuthenticated
      ? [
          { id: 'security', label: 'Security', icon: ShieldCheck },
          { id: 'data', label: 'Data Management', icon: Database }
        ]
      : [{ id: 'data', label: 'Data Management', icon: Database }]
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
      <h1 className="sr-only">Settings</h1>
      <PageSidebarLayout
        stableSidebar
        contentLabel="Settings"
        sidebar={
          <PageTabs
            groups={groups}
            activeId={activeTab}
            onSelect={selectTab}
            ariaLabel="Settings sections"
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
            <SettingsHeading icon={Database} title="Data Management" />
            <DataManagement />
          </div>
        )}
      </PageSidebarLayout>
    </div>
  );
});

SettingsPage.displayName = 'SettingsPage';
export default SettingsPage;
