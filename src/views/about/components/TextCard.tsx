import { type ReactNode } from 'react';

import { InfoCard } from '@/ui/layout/Sidebar/SectionParts';
import { RichText } from '@/ui/RichText';
import { TEXT_VALUES } from '@/views/about/utils/aboutConstants';

export function TextCard({
  title,
  body,
  children
}: {
  title: string;
  body: readonly string[];
  children?: ReactNode;
}) {
  return (
    <InfoCard title={title}>
      {body.map((paragraph) => (
        <p key={paragraph}>
          <RichText text={paragraph} values={TEXT_VALUES} />
        </p>
      ))}
      {children}
    </InfoCard>
  );
}
