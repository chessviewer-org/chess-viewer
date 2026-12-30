import { HeartHandshake } from '@/assets/icons/pageIcons';
import { RichText } from '@/ui/RichText';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import { PROJECT_LINKS } from '@/views/about/utils/thanksLinks';

import { SectionIntro } from './SectionIntro';

export function ThanksSection() {
  const { page, thanks } = aboutText.read();
  const [lead, ...paragraphs] = thanks.body;
  return (
    <div className={styles.section}>
      <SectionIntro
        icon={HeartHandshake}
        title={page.tabs.thanks}
        lead={lead}
      />
      <div className={styles.thanksBody}>
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>
            <RichText text={paragraph} values={PROJECT_LINKS} />
          </p>
        ))}
      </div>
    </div>
  );
}
