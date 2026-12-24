import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { Link, Redirect, useLocation, useSearch } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';

import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Code2,
  Cpu,
  Download,
  HelpCircle,
  History,
  Layers,
  List,
  MousePointer,
  Settings,
  Sparkles,
  Zap
} from '@/assets/icons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { docsBreadcrumbSchema } from '@/config/seo/seoSchemas';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { Lead } from '@/ui/layout/Sidebar/SectionParts';
import sectionStyles from '@/ui/layout/Sidebar/styles/section-parts.module.scss';
import { Seo } from '@/ui/Seo';

import { batchSection } from './components/BatchSection';
import type { DocChapter } from './components/DocsParts';
import { DocsSearch } from './components/DocsSearch';
import { editorSection } from './components/EditorSection';
import { enginesSection } from './components/EnginesSection';
import { exportSection } from './components/ExportSection';
import { fairyChessSection } from './components/FairyChessSection';
import { historySection } from './components/HistorySection';
import { latexSection } from './components/LatexSection';
import { notationSection } from './components/NotationSection';
import { overviewSection } from './components/OverviewSection';
import { settingsSection } from './components/SettingsSection';
import { shortcutsSection } from './components/ShortcutsSection';
import { troubleshootingSection } from './components/TroubleshootingSection';
import styles from './styles/docs.module.scss';
import { docHref } from './utils/docHref';

const GROUPS: readonly { label: string; chapters: readonly DocChapter[] }[] = [
  {
    label: 'Start here',
    chapters: [
      { id: 'overview', title: 'Overview', icon: BookOpen, ...overviewSection },
      {
        id: 'editor',
        title: 'Standard editor',
        icon: MousePointer,
        ...editorSection
      },
      {
        id: 'engines',
        title: 'Computer analysis',
        icon: Cpu,
        ...enginesSection
      }
    ]
  },
  {
    label: 'Compose & publish',
    chapters: [
      {
        id: 'fairy-chess',
        title: 'Fairy Chess Studio',
        icon: Sparkles,
        ...fairyChessSection
      },
      { id: 'export', title: 'Image export', icon: Download, ...exportSection },
      { id: 'batch', title: 'Batch export', icon: Layers, ...batchSection },
      { id: 'latex', title: 'LaTeX Studio', icon: Code2, ...latexSection }
    ]
  },
  {
    label: 'Manage your work',
    chapters: [
      {
        id: 'history',
        title: 'History and favorites',
        icon: History,
        ...historySection
      },
      {
        id: 'settings',
        title: 'Settings and account',
        icon: Settings,
        ...settingsSection
      }
    ]
  },
  {
    label: 'Reference',
    chapters: [
      {
        id: 'notation',
        title: 'Position notation',
        icon: List,
        ...notationSection
      },
      {
        id: 'shortcuts',
        title: 'Keyboard and touch',
        icon: Zap,
        ...shortcutsSection
      },
      {
        id: 'troubleshooting',
        title: 'Troubleshooting',
        icon: HelpCircle,
        ...troubleshootingSection
      }
    ]
  }
];

const CHAPTERS = GROUPS.flatMap(({ chapters }) => chapters);

function ChapterLinks({ active }: { active: DocChapter }) {
  return (
    <nav aria-label="Documentation chapters">
      {GROUPS.map(({ label, chapters }) => (
        <div key={label} className={styles.chapterGroup}>
          <p className={styles.groupLabel}>{label}</p>
          <ul className={styles.chapterList}>
            {chapters.map(({ id, title, icon: Icon }) => (
              <li key={id}>
                <Link
                  href={docHref(id)}
                  aria-current={active.id === id ? 'page' : undefined}
                  className={styles.chapterLink}
                >
                  <Icon aria-hidden="true" />
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ChapterFooter({ index }: { index: number }) {
  const previous = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  return (
    <nav aria-label="Page sequence" className={styles.chapterFooter}>
      {previous && (
        <Link className={styles.sequenceLink} href={docHref(previous.id)}>
          <ArrowLeft aria-hidden="true" />
          <span>
            <small>Previous chapter</small>
            {previous.title}
          </span>
        </Link>
      )}
      {next && (
        <Link className={styles.sequenceLink} href={docHref(next.id)}>
          <span>
            <small>Next chapter</small>
            {next.title}
          </span>
          <ChevronRight aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

function ChapterTopic({
  id,
  title,
  body
}: {
  id: string;
  title: string;
  body: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={sectionStyles.infoCard}>
      <h2
        id={id}
        tabIndex={-1}
        className={`${sectionStyles.infoCardTitle} ${styles.topicHeading}`}
      >
        {title}
      </h2>
      <div className={`${sectionStyles.infoCardBody} ${styles.topicBody}`}>
        {body}
      </div>
    </section>
  );
}

export default function DocsPage() {
  const [location] = useLocation();
  const legacyTab = new URLSearchParams(useSearch()).get('tab');
  const requested = location.split('/')[2];
  const index = Math.max(
    0,
    CHAPTERS.findIndex(({ id }) => id === requested)
  );
  const chapter = CHAPTERS[index]!;
  const path = docHref(chapter.id);
  const ChapterIcon = chapter.icon;
  const selection = useHistoryState<{ docsTopic?: string } | null>();
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(chapter.id);

  useLayoutEffect(() => {
    const topic = selection?.docsTopic;
    const target =
      topic && chapter.topics.some(({ id }) => id === topic)
        ? document.getElementById(topic)
        : null;
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    } else if (topic === '' || previous.current !== chapter.id) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    previous.current = chapter.id;
  }, [chapter, selection]);

  return (
    <div className={styles.page}>
      {index === 0 && CHAPTERS.some(({ id }) => id === legacyTab) && (
        <Redirect to={docHref(legacyTab!)} replace />
      )}
      <Seo
        {...getRouteSeo(path)}
        schema={
          index === 0 ? undefined : docsBreadcrumbSchema(path, chapter.title)
        }
      />
      <PageSidebarLayout
        stableSidebar
        contentLabel="Documentation"
        sidebar={<ChapterLinks active={chapter} />}
      >
        <header className={styles.intro}>
          <h1 ref={heading} tabIndex={-1} className={sectionStyles.heading}>
            <ChapterIcon
              className={sectionStyles.headingIcon}
              aria-hidden="true"
            />
            {index === 0 ? 'ChessViewer handbook' : chapter.title}
          </h1>
          <Lead>{chapter.intro}</Lead>
          {index === 0 && (
            <div className={styles.entryLinks}>
              <Link href="/docs/editor">
                Read the editor guide <ChevronRight aria-hidden="true" />
              </Link>
              <Link href="/">
                Open the editor <ChevronRight aria-hidden="true" />
              </Link>
            </div>
          )}
        </header>
        <DocsSearch chapters={CHAPTERS} key={chapter.id} />
        <article className={styles.section} aria-label={chapter.title}>
          {chapter.topics.map((topic) => (
            <ChapterTopic key={topic.id} {...topic} />
          ))}
          <ChapterFooter index={index} />
        </article>
      </PageSidebarLayout>
    </div>
  );
}
