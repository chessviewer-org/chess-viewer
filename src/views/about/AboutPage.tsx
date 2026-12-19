import { memo, Suspense } from 'react';

import {
  Code2,
  Heart,
  HeartHandshake,
  HelpCircle,
  History,
  Info,
  Mail,
  Shield
} from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { ORGANIZATION_SCHEMA, WEBSITE_SCHEMA } from '@/config/seo/seoSchemas';
import { pageModule } from '@/lib/platform/pageModule';
import { usePageTab } from '@/ui/layout/Sidebar/hooks/usePageTab';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { type PageTabGroup, PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { Seo } from '@/ui/Seo';

import {
  AboutMainSection,
  ContactSection,
  ContributeSection,
  DonateSection,
  FaqSection,
  PrivacySection,
  ThanksSection
} from './components';
import styles from './styles/about.module.scss';

const ChangelogSection = pageModule(() =>
  import('./components/ChangelogSection').then(
    ({ ChangelogSection: component }) => ({ default: component })
  )
).Component;

// Constants
const groups: readonly PageTabGroup[] = [
  {
    label: 'Project',
    items: [
      { id: 'about', label: 'About ChessViewer', icon: Info },
      { id: 'changelog', label: 'Changelog', icon: History },
      { id: 'privacy', label: 'Privacy', icon: Shield }
    ]
  },
  {
    label: 'Help',
    items: [
      { id: 'faq', label: 'FAQ', icon: HelpCircle },
      { id: 'contact', label: 'Contact', icon: Mail }
    ]
  },
  {
    label: 'Community',
    items: [
      { id: 'contribute', label: 'Contribute', icon: Code2 },
      { id: 'donate', label: 'Donate', icon: Heart },
      { id: 'thanks', label: 'Thanks', icon: HeartHandshake }
    ]
  }
];

const DEFAULT_TAB = 'about';

const AboutPage = memo(function AboutPage() {
  const { activeTab, selectTab } = usePageTab(groups, DEFAULT_TAB, {
    transition: true,
    scrollToTop: true
  });

  return (
    <div className={styles.page}>
      <Seo
        {...getRouteSeo('/about')}
        schema={[WEBSITE_SCHEMA, ORGANIZATION_SCHEMA]}
      />
      <h1 className="sr-only">About ChessViewer</h1>
      <PageSidebarLayout
        contentLabel="About content"
        sidebar={
          <PageTabs
            groups={groups}
            activeId={activeTab}
            onSelect={selectTab}
            ariaLabel="About sections"
          />
        }
      >
        {activeTab === 'about' && <AboutMainSection />}
        {activeTab === 'changelog' && (
          <Suspense
            fallback={
              <p role="status" className={styles.status}>
                Loading changelog…
              </p>
            }
          >
            <ChangelogSection />
          </Suspense>
        )}
        {activeTab === 'faq' && <FaqSection />}
        {activeTab === 'contact' && <ContactSection />}
        {activeTab === 'privacy' && <PrivacySection />}
        {activeTab === 'contribute' && <ContributeSection />}
        {activeTab === 'donate' && <DonateSection />}
        {activeTab === 'thanks' && <ThanksSection />}
      </PageSidebarLayout>
    </div>
  );
});

AboutPage.displayName = 'AboutPage';
export default AboutPage;
