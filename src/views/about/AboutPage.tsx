import { memo, Suspense, useMemo } from 'react';

import {
  Code2,
  Heart,
  HeartHandshake,
  HelpCircle,
  History,
  Info,
  type LucideIcon,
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

import { type AboutText, aboutText } from './aboutText';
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

type AboutTab = keyof AboutText['page']['tabs'];

const TABS: Record<AboutTab, LucideIcon> = {
  about: Info,
  changelog: History,
  privacy: Shield,
  faq: HelpCircle,
  contact: Mail,
  contribute: Code2,
  donate: Heart,
  thanks: HeartHandshake
};

function tabGroups({ groups, tabs }: AboutText['page']): PageTabGroup[] {
  const items = (...ids: AboutTab[]) =>
    ids.map((id) => ({ id, label: tabs[id], icon: TABS[id] }));
  return [
    { label: groups.project, items: items('about', 'changelog', 'privacy') },
    { label: groups.help, items: items('faq', 'contact') },
    {
      label: groups.community,
      items: items('contribute', 'donate', 'thanks')
    }
  ];
}

const DEFAULT_TAB = 'about';

const AboutPage = memo(function AboutPage() {
  const text = aboutText.read().page;
  const groups = useMemo(() => tabGroups(text), [text]);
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
      <h1 className="sr-only">{text.title}</h1>
      <PageSidebarLayout
        contentLabel={text.content}
        sidebar={
          <PageTabs
            groups={groups}
            activeId={activeTab}
            onSelect={selectTab}
            ariaLabel={text.sections}
          />
        }
      >
        {activeTab === 'about' && <AboutMainSection />}
        {activeTab === 'changelog' && (
          <Suspense
            fallback={
              <p role="status" className={styles.status}>
                {text.loading}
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
