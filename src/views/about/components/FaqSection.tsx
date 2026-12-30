import { HelpCircle } from '@/assets/icons/pageIcons';
import { FAQItem } from '@/ui/layout/Sidebar/SectionParts';
import { RichText } from '@/ui/RichText';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';

import { SectionIntro } from './SectionIntro';

export function FaqSection() {
  const { title, lead, items } = aboutText.read().faq;
  return (
    <div className={styles.section}>
      <SectionIntro icon={HelpCircle} title={title} lead={lead} />
      <div className={styles.faqList}>
        {items.map(({ q, a }) => (
          <FAQItem key={q} q={q} a={<RichText text={a} />} />
        ))}
      </div>
    </div>
  );
}
