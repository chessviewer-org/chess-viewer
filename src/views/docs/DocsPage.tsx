import { useLayoutEffect, useMemo, useRef } from 'react';

import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Cpu,
  Download,
  History,
  type LucideIcon,
  MousePointer,
  Settings
} from '@/assets/icons';
import {
  Code2,
  HelpCircle,
  Layers,
  List,
  Sparkles,
  Zap
} from '@/assets/icons/pageIcons';
import { getRouteSeo } from '@/config/seo/seoRoutes';
import { docsBreadcrumbSchema } from '@/config/seo/seoSchemas';
import { useHistoryState, useSearch } from '@/lib/routing/hooks/useAddress';
import { useNavigate, usePath } from '@/lib/routing/hooks/useRouting';
import { PageSidebarLayout } from '@/ui/layout/Sidebar/PageSidebarLayout';
import { Lead } from '@/ui/layout/Sidebar/SectionParts';
import sectionStyles from '@/ui/layout/Sidebar/styles/section-parts.module.scss';
import { Link } from '@/ui/Link';
import { RichText } from '@/ui/RichText';
import { Seo } from '@/ui/Seo';

import { type DocBlock, DocBlocks } from './components/DocsBlocks';
import { DocsSearch } from './components/DocsSearch';
import { type Handbook, handbook } from './handbook';
import styles from './styles/docs.module.scss';
import { docHref } from './utils/docHref';
import type { DocChapter } from './utils/searchHandbook';

type ChapterId = Exclude<keyof Handbook, 'page'>;

const GROUPS = [
  { label: 'start', chapters: ['overview', 'editor', 'engines'] },
  { label: 'compose', chapters: ['fairy-chess', 'export', 'batch', 'latex'] },
  { label: 'manage', chapters: ['history', 'settings'] },
  {
    label: 'reference',
    chapters: ['notation', 'shortcuts', 'troubleshooting']
  }
] as const satisfies readonly {
  label: keyof Handbook['page']['groups'];
  chapters: readonly ChapterId[];
}[];

const CHAPTER_IDS: readonly ChapterId[] = GROUPS.flatMap(
  ({ chapters }) => chapters
);

const ICONS: Record<ChapterId, LucideIcon> = {
  overview: BookOpen,
  editor: MousePointer,
  engines: Cpu,
  'fairy-chess': Sparkles,
  export: Download,
  batch: Layers,
  latex: Code2,
  history: History,
  settings: Settings,
  notation: List,
  shortcuts: Zap,
  troubleshooting: HelpCircle
};

interface ChapterLinksProps {
  active: ChapterId;
}

function ChapterLinks({ active }: ChapterLinksProps) {
  const text = handbook.read();
  return (
    <nav aria-label={text.page.chapters}>
      {GROUPS.map(({ label, chapters }) => (
        <div key={label} className={styles.chapterGroup}>
          <p className={styles.groupLabel}>{text.page.groups[label]}</p>
          <ul className={styles.chapterList}>
            {chapters.map((id) => {
              const Icon = ICONS[id];
              return (
                <li key={id}>
                  <Link
                    href={docHref(id)}
                    aria-current={active === id ? 'page' : undefined}
                    className={styles.chapterLink}
                  >
                    <Icon aria-hidden="true" />
                    {text[id].title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

interface ChapterFooterProps {
  index: number;
}

function ChapterFooter({ index }: ChapterFooterProps) {
  const text = handbook.read();
  const previous = CHAPTER_IDS[index - 1];
  const next = CHAPTER_IDS[index + 1];
  return (
    <nav aria-label={text.page.sequence} className={styles.chapterFooter}>
      {previous && (
        <Link className={styles.sequenceLink} href={docHref(previous)}>
          <ArrowLeft className={styles.directional} aria-hidden="true" />
          <span>
            <small>{text.page.previous}</small>
            {text[previous].title}
          </span>
        </Link>
      )}
      {next && (
        <Link className={styles.sequenceLink} href={docHref(next)}>
          <span>
            <small>{text.page.next}</small>
            {text[next].title}
          </span>
          <ChevronRight className={styles.directional} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

interface ChapterTopicProps {
  id: string;
  title: string;
  body: readonly DocBlock[];
}

function ChapterTopic({ id, title, body }: ChapterTopicProps) {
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
        <DocBlocks blocks={body} />
      </div>
    </section>
  );
}

export default function DocsPage() {
  const location = usePath();
  const navigate = useNavigate();
  const legacyTab = new URLSearchParams(useSearch()).get('tab');
  const requested = location.split('/')[2];
  const index = Math.max(
    0,
    CHAPTER_IDS.findIndex((id) => id === requested)
  );
  const legacyChapter = CHAPTER_IDS.find((known) => known === legacyTab);
  const id = CHAPTER_IDS[index] ?? 'overview';
  const text = handbook.read();
  const chapters = useMemo<DocChapter[]>(
    () =>
      CHAPTER_IDS.map((chapterId) => ({ id: chapterId, ...text[chapterId] })),
    [text]
  );
  const chapter = text[id];
  const path = docHref(id);
  const ChapterIcon = ICONS[id];
  const selection = useHistoryState() as { docsTopic?: string } | null;
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(id);

  useLayoutEffect(() => {
    if (index === 0 && legacyChapter)
      navigate(docHref(legacyChapter), { replace: true });
  }, [index, legacyChapter, navigate]);

  useLayoutEffect(() => {
    const topic = selection?.docsTopic;
    const target =
      topic && Object.hasOwn(chapter.topics, topic)
        ? document.getElementById(topic)
        : null;
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    } else if (topic === '' || previous.current !== id) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    previous.current = id;
  }, [chapter, id, selection]);

  return (
    <div className={styles.page}>
      <Seo
        {...getRouteSeo(path)}
        schema={
          index === 0 ? undefined : docsBreadcrumbSchema(path, chapter.title)
        }
      />
      <PageSidebarLayout
        stableSidebar
        contentLabel={text.page.content}
        sidebar={<ChapterLinks active={id} />}
      >
        <header className={styles.intro}>
          <h1 ref={heading} tabIndex={-1} className={sectionStyles.heading}>
            <ChapterIcon
              className={sectionStyles.headingIcon}
              aria-hidden="true"
            />
            {index === 0 ? text.page.title : chapter.title}
          </h1>
          <Lead>
            <RichText text={chapter.intro} />
          </Lead>
          {index === 0 && (
            <div className={styles.entryLinks}>
              <Link href="/docs/editor">
                {text.page.readGuide}
                <ChevronRight
                  className={styles.directional}
                  aria-hidden="true"
                />
              </Link>
              <Link href="/">
                {text.page.openEditor}
                <ChevronRight
                  className={styles.directional}
                  aria-hidden="true"
                />
              </Link>
            </div>
          )}
        </header>
        <DocsSearch chapters={chapters} key={id} />
        <article className={styles.section} aria-label={chapter.title}>
          {Object.entries(chapter.topics).map(([topicId, topic]) => (
            <ChapterTopic key={topicId} id={topicId} {...topic} />
          ))}
          <ChapterFooter index={index} />
        </article>
      </PageSidebarLayout>
    </div>
  );
}
