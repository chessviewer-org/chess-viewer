import { memo, useMemo } from 'react';

import { t } from '@/lib/language/translate';
import {
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';
import { PaperBoard } from '@/views/latex/components/PaperBoard/PaperBoard';
import { boardPreviewPosition } from '@/views/latex/utils/boardPreview';
import {
  captionContext,
  captionLayout
} from '@/views/latex/utils/previewCaption';

import styles from './styles/preview-panel.module.scss';

interface PreviewCardProps {
  position: StudioPosition;
  number: number;
  settings: StudioSettings;
}

export const PreviewCard = memo(function PreviewCard({
  position,
  number,
  settings
}: PreviewCardProps) {
  const context = useMemo(() => captionContext(position.fen), [position.fen]);
  const layout = captionLayout(position, number, settings, context);
  const lines = layout.above.filter(([, text]) => text);

  return (
    <figure className={styles.previewCard}>
      <figcaption className={styles.caption}>
        {lines.map(([key, text]) => (
          <p
            key={key}
            className={
              key === 'heading'
                ? styles.captionHeading
                : key.startsWith('author') || key === 'players'
                  ? styles.captionAuthor
                  : styles.captionCredit
            }
          >
            {text}
          </p>
        ))}
      </figcaption>
      <PaperBoard
        {...boardPreviewPosition(position)}
        latexPackage={settings.latexPackage}
        showCoords={settings.showCoords}
        alt={t('Diagram {number}', { number })}
        className={styles.board}
      />
      {context.valid && (
        <div className={styles.composition}>
          {context.composition.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}

      <div className={styles.captionBelow}>
        {(layout.left || layout.right) && (
          <p
            className={styles.captionSides}
            data-emphasis={layout.emphasis || undefined}
          >
            <span>{layout.left}</span>
            <span>{layout.right}</span>
          </p>
        )}
        {layout.center && (
          <p className={styles.captionCenter}>{layout.center}</p>
        )}
        {layout.after && <p className={styles.captionAfter}>{layout.after}</p>}
      </div>
    </figure>
  );
});
