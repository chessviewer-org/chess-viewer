import { Shield } from '@/assets/icons/pageIcons';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';

import { SectionIntro } from './SectionIntro';
import { TextCard } from './TextCard';

export function PrivacySection() {
  const { page, privacy } = aboutText.read();
  return (
    <div className={styles.section}>
      <SectionIntro
        icon={Shield}
        title={page.tabs.privacy}
        lead={privacy.lead}
      />
      {privacy.cards.map((card) => (
        <TextCard key={card.title} {...card} />
      ))}
    </div>
  );
}
