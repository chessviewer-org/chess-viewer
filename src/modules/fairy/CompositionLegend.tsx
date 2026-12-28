import { compositionPieces, compositionSummary } from 'problemist/popeye';
import { memo } from 'react';

import { t } from '@/lib/language/translate';
import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import { invisibleCount } from '@/lib/popeye/invisible';

import styles from './styles/composition-legend.module.scss';

interface CompositionLegendProps {
  fen: string;
  pieceImages?: Record<string, HTMLImageElement>;
}

function read(fen: string) {
  try {
    return { summary: compositionSummary(fen), pieces: compositionPieces(fen) };
  } catch {
    return null;
  }
}

export const CompositionLegend = memo(function CompositionLegend({
  fen,
  pieceImages
}: CompositionLegendProps) {
  const details = read(fen);
  if (!details?.summary) return null;
  const { summary, pieces } = details;
  const invisible = summary.remarks.map(invisibleCount).find(Boolean);
  return (
    <section aria-label={t('Fairy problem details')} className={styles.legend}>
      {summary.credits.length > 0 && (
        <p className={styles.credits}>{summary.credits.join(' · ')}</p>
      )}
      <dl className={styles.headline}>
        {summary.stipulation && (
          <div className={styles.fact}>
            <dt>{t('Stipulation')}</dt>
            <dd className={styles.stipulation}>{summary.stipulation}</dd>
          </div>
        )}
        <div className={styles.fact}>
          <dt>{t('Pieces')}</dt>
          <dd className={styles.count}>
            {summary.count}
            {invisible && ` + ${invisible} TI`}
          </dd>
        </div>
        {summary.conditions.length > 0 && (
          <div className={styles.fact}>
            <dt>{t('Conditions')}</dt>
            <dd>{summary.conditions.join(', ')}</dd>
          </div>
        )}
      </dl>
      {(pieces.length > 0 || summary.twins.length > 0) && (
        <details className={styles.details}>
          <summary className={styles.summary}>
            {[
              pieces.length > 0 &&
                t('Fairy pieces ({count})', { count: pieces.length }),
              summary.twins.length > 0 &&
                t('Twins ({count})', { count: summary.twins.length })
            ]
              .filter(Boolean)
              .join(' · ')}
          </summary>
          {summary.twins.length > 0 && (
            <ul className={styles.twins}>
              {[...new Set(summary.twins)].map((twin) => (
                <li key={twin}>{twin}</li>
              ))}
            </ul>
          )}
          {pieces.length > 0 && (
            <ul className={styles.pieces}>
              {pieces.map(({ label, squares, cell }) => {
                const key = getPieceKey(cell);
                const image = key ? pieceImages?.[key] : undefined;
                return (
                  <li key={label} className={styles.piece}>
                    {image && (
                      <img
                        src={image.src}
                        alt=""
                        width={20}
                        height={20}
                        className={styles.image}
                      />
                    )}
                    <span className={styles.description}>
                      {label}{' '}
                      <span className={styles.squares}>
                        {squares.join('; ')}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </details>
      )}
    </section>
  );
});
