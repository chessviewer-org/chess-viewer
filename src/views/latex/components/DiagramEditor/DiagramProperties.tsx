import { type ReactNode, useId } from 'react';

import { oneOf, useViewState } from '@/lib/hooks/useViewState';
import { t } from '@/lib/language/translate';
import type {
  PositionWarnings,
  StudioPosition
} from '@/modules/latex/project/projectModel';
import { sectionPanelId, sectionTabId } from '@/ui/SectionTabs/sectionIds';
import {
  SectionTabs,
  TabCount,
  TabWarning
} from '@/ui/SectionTabs/SectionTabs';

import styles from './styles/diagram-editor.module.scss';

const propertiesTabOf = oneOf(
  ['caption', 'problem', 'notes', 'marks'],
  'caption'
);

type PropertiesTab = ReturnType<typeof propertiesTabOf>;

interface DiagramPropertiesProps {
  position: StudioPosition;
  isGame: boolean;
  captionInNotes: boolean;
  marksSupported: boolean;
  warnings: PositionWarnings;
  sections: Record<PropertiesTab, ReactNode>;
}

function filledCount(...values: string[]): ReactNode {
  const filled = values.filter((value) => value.trim() !== '').length;
  return filled > 0 && <TabCount value={filled} />;
}

export function DiagramProperties({
  position,
  isGame,
  captionInNotes,
  marksSupported,
  warnings,
  sections
}: DiagramPropertiesProps) {
  const id = useId();
  const [stored, setTab] = useViewState(
    'cv_latex_properties',
    'caption',
    propertiesTabOf
  );
  const tab = isGame && stored === 'problem' ? 'caption' : stored;
  const ignored = [
    ...warnings.squares,
    ...warnings.rings,
    ...warnings.arrows
  ].join(', ');
  const marksBadge = ignored ? (
    <TabWarning label={t('Ignored: {values}', { values: ignored })} />
  ) : (
    filledCount(position.squares, position.rings, position.arrows)
  );

  return (
    <div className={styles.properties}>
      <SectionTabs
        id={id}
        label={t('Diagram details')}
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'caption', label: t('Caption') },
          ...(isGame
            ? []
            : [
                {
                  id: 'problem' as const,
                  label: t('Problem'),
                  badge: filledCount(
                    position.twins,
                    position.condition,
                    position.dedication,
                    position.after,
                    position.version
                  )
                }
              ]),
          {
            id: 'notes',
            label: t('Solution'),
            badge: filledCount(
              captionInNotes ? position.caption : '',
              position.remark,
              position.solution
            )
          },
          {
            id: 'marks',
            label: t('Marks'),
            badge: marksSupported && marksBadge
          }
        ]}
      />
      <div
        role="tabpanel"
        id={sectionPanelId(id, tab)}
        aria-labelledby={sectionTabId(id, tab)}
        className={styles.propertiesPanel}
      >
        {sections[tab]}
      </div>
    </div>
  );
}
