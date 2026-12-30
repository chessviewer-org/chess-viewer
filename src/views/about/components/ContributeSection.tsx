import { BookOpen, Bug, Languages } from '@/assets/icons';
import { Code2, GitPullRequest, Scale } from '@/assets/icons/pageIcons';
import { REPO_ISSUES_URL, REPO_URL } from '@/config/projectLinks';
import { ExternalLinkButton, InfoCard } from '@/ui/layout/Sidebar/SectionParts';
import { RichText } from '@/ui/RichText';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import {
  REPO_CONTRIBUTING_URL,
  REPO_DOCS_URL,
  REPO_LICENSE_URL
} from '@/views/about/utils/aboutConstants';

import { SectionIntro } from './SectionIntro';
import { TextCard } from './TextCard';

export function ContributeSection() {
  const { page, contribute } = aboutText.read();
  return (
    <div className={styles.section}>
      <SectionIntro
        icon={Code2}
        title={page.tabs.contribute}
        lead={contribute.lead}
      />

      <TextCard title={contribute.tech.title} body={contribute.tech.body}>
        <div className={styles.actions}>
          <ExternalLinkButton href={REPO_URL} icon={Code2} variant="primary">
            {contribute.tech.source}
          </ExternalLinkButton>
          <ExternalLinkButton href={REPO_DOCS_URL} icon={BookOpen}>
            {contribute.tech.docs}
          </ExternalLinkButton>
        </div>
      </TextCard>

      <TextCard title={contribute.license.title} body={contribute.license.body}>
        <ExternalLinkButton
          href={REPO_LICENSE_URL}
          icon={Scale}
          className={styles.cta}
        >
          {contribute.license.action}
        </ExternalLinkButton>
      </TextCard>

      <InfoCard title={contribute.help.title}>
        <ul className={styles.noteList}>
          <li className={styles.note}>
            <GitPullRequest className={styles.noteIcon} aria-hidden="true" />
            <span>
              <RichText text={contribute.help.code} />
            </span>
          </li>
          <li className={styles.note}>
            <Bug className={styles.noteIcon} aria-hidden="true" />
            <span>
              <RichText text={contribute.help.bugs} />
            </span>
          </li>
          <li className={styles.note}>
            <BookOpen className={styles.noteIcon} aria-hidden="true" />
            <span>
              <RichText text={contribute.help.docs} />
            </span>
          </li>
          <li className={styles.note}>
            <Languages className={styles.noteIcon} aria-hidden="true" />
            <span>
              <RichText text={contribute.help.share} />
            </span>
          </li>
        </ul>
        <div className={styles.actionsSpaced}>
          <ExternalLinkButton
            href={REPO_CONTRIBUTING_URL}
            icon={GitPullRequest}
          >
            {contribute.help.guide}
          </ExternalLinkButton>
          <ExternalLinkButton href={REPO_ISSUES_URL} icon={Bug}>
            {contribute.help.issues}
          </ExternalLinkButton>
        </div>
      </InfoCard>
    </div>
  );
}
