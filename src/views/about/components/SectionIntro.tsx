import type { LucideIcon } from '@/assets/icons';
import type { TextValues } from '@/lib/utils/richText';
import { Lead, SectionHeading } from '@/ui/layout/Sidebar/SectionParts';
import { RichText } from '@/ui/RichText';
import styles from '@/views/about/styles/about.module.scss';
import { TEXT_VALUES } from '@/views/about/utils/aboutConstants';

interface SectionIntroProps {
  icon: LucideIcon;
  title: string;
  lead: string;
  values?: TextValues;
}

export function SectionIntro({
  icon,
  title,
  lead,
  values = TEXT_VALUES
}: SectionIntroProps) {
  return (
    <div className={styles.intro}>
      <SectionHeading icon={icon} title={title} />
      <Lead>
        <RichText text={lead} values={values} />
      </Lead>
    </div>
  );
}
