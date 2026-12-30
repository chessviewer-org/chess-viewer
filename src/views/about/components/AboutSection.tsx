import { Globe, Info } from '@/assets/icons';
import { Scale, Server } from '@/assets/icons/pageIcons';
import { REPO_URL } from '@/config/projectLinks';
import { FactList, FactRow, InfoCard } from '@/ui/layout/Sidebar/SectionParts';
import { RichText } from '@/ui/RichText';
import { aboutText } from '@/views/about/aboutText';
import styles from '@/views/about/styles/about.module.scss';
import { LICENSE_NAME } from '@/views/about/utils/aboutConstants';

import { SectionIntro } from './SectionIntro';
import { TextCard } from './TextCard';

interface ListCardProps {
  title: string;
  items: readonly string[];
}

function ListCard({ title, items }: ListCardProps) {
  return (
    <InfoCard title={title}>
      <ul className={styles.featureList}>
        {items.map((item) => (
          <li key={item}>
            <RichText text={item} />
          </li>
        ))}
      </ul>
    </InfoCard>
  );
}

export function AboutSection() {
  const { page, about } = aboutText.read();
  const { glance } = about;
  return (
    <div className={styles.sectionWide}>
      <SectionIntro icon={Info} title={page.title} lead={about.lead} />
      <TextCard {...about.why} />
      <ListCard {...about.audience} />
      <ListCard {...about.features} />
      <TextCard {...about.account} />
      <TextCard {...about.idea} />
      <div className={styles.glance}>
        <h3 className={styles.glanceTitle}>{glance.title}</h3>
        <FactList>
          <FactRow icon={Scale} label={glance.license} value={LICENSE_NAME} />
          <FactRow
            icon={Globe}
            label={glance.source}
            value={<RichText text={`[GitHub](${REPO_URL})`} />}
          />
          <FactRow
            icon={Server}
            label={glance.account}
            value={glance.accountValue}
          />
        </FactList>
      </div>
    </div>
  );
}
