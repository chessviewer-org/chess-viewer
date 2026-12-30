import { Bug, Mail } from '@/assets/icons';
import { MessageSquare, ShieldAlert } from '@/assets/icons/pageIcons';
import { CONTACT_EMAIL, REPO_ISSUES_URL } from '@/config/projectLinks';
import {
  ExternalLinkButton,
  MailButton
} from '@/ui/layout/Sidebar/SectionParts';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import { REPO_DISCUSSIONS_URL } from '@/views/about/utils/aboutConstants';

import { SectionIntro } from './SectionIntro';
import { TextCard } from './TextCard';

export function ContactSection() {
  const { page, contact } = aboutText.read();
  return (
    <div className={styles.section}>
      <SectionIntro icon={Mail} title={page.tabs.contact} lead={contact.lead} />

      <TextCard title={contact.bug.title} body={contact.bug.body}>
        <ExternalLinkButton
          href={REPO_ISSUES_URL}
          icon={Bug}
          variant="primary"
          className={styles.cta}
        >
          {contact.bug.action}
        </ExternalLinkButton>
      </TextCard>

      <TextCard title={contact.question.title} body={contact.question.body}>
        <ExternalLinkButton
          href={REPO_DISCUSSIONS_URL}
          icon={MessageSquare}
          className={styles.cta}
        >
          {contact.question.action}
        </ExternalLinkButton>
      </TextCard>

      <TextCard title={contact.email.title} body={contact.email.body}>
        <div className={styles.actions}>
          <MailButton email={CONTACT_EMAIL} icon={Mail}>
            {CONTACT_EMAIL}
          </MailButton>
        </div>
      </TextCard>

      <TextCard title={contact.security.title} body={contact.security.body}>
        <div className={styles.actions}>
          <MailButton
            email={CONTACT_EMAIL}
            subject="Security report"
            icon={ShieldAlert}
          >
            {contact.security.action}
          </MailButton>
        </div>
      </TextCard>
    </div>
  );
}
