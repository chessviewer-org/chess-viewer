import type React from 'react';
import { memo } from 'react';

import { Check, Copy, Pencil } from '@/assets/icons';
import { useCopyToClipboard } from '@/lib/hooks/useDOM';
import { t, tCount } from '@/lib/language/translate';
import { MiniPreview } from '@/modules/board/MiniPreview/MiniPreview';
import { describePosition } from '@/modules/history/store/historyMetaCore';
import { type TabType } from '@/views/history/hooks/useFENHistoryPage';
import styles from '@/views/history/styles/history-card.module.scss';

import { CardBadges } from './CardBadges';
import { CardFooter } from './CardFooter';
import type { FENHistoryEntry } from './historyCardTypes';

export type { FENHistoryEntry };

interface FENHistoryGridItemProps {
  entry: FENHistoryEntry;
  selected: boolean;
  activeTab: TabType;
  lightSquare: string;
  darkSquare: string;
  pieceImages: Record<string, HTMLImageElement>;
  piecesLoading: boolean;
  formatDate: (ts: number) => string;
  formatTime: (ts: number) => string;
  handleReactivate: (id: number) => void;
  handleDelete: (id: number) => void;
  handleLoad: (fen: string) => void;
  handleToggleFavorite: (id: number) => void;
  handleSelect: (id: number) => void;
  handleEdit: (id: number) => void;
}

export const FENHistoryGridItem: React.FC<FENHistoryGridItemProps> = memo(
  ({
    entry,
    selected,
    activeTab,
    lightSquare,
    darkSquare,
    pieceImages,
    piecesLoading,
    formatDate,
    formatTime,
    handleReactivate,
    handleDelete,
    handleLoad,
    handleToggleFavorite,
    handleSelect,
    handleEdit
  }) => {
    const timestamp = entry.createdAt ?? entry.timestamp ?? entry.archivedAt;
    const [copied, copyFen] = useCopyToClipboard();
    const handleCopy = () => copyFen(entry.fen);
    const info = describePosition(entry.fen);
    const heading = entry.title ?? info.title ?? t('Untitled position');
    const details = [
      info.author,
      info.stipulation,
      info.conditions,
      tCount('{count} piece', '{count} pieces', info.pieces)
    ].filter(Boolean);
    const isDraft = entry.dragSessionId !== undefined && !entry.isFavorite;

    return (
      <div className={styles.card} data-selected={selected || undefined}>
        <div className={styles.preview}>
          <label className={styles.selectHit}>
            <input
              type="checkbox"
              checked={selected}
              onChange={() => handleSelect(entry.id)}
              aria-label={t('Select {name}', { name: heading })}
              className={styles.select}
            />
          </label>
          <MiniPreview
            fen={entry.fen}
            lightSquare={lightSquare}
            darkSquare={darkSquare}
            pieceImages={pieceImages}
            piecesLoading={piecesLoading}
          />
        </div>

        <div className={styles.body}>
          <div className={styles.header}>
            <div className={styles.titleRow}>
              <h3
                className={`${styles.title} ${entry.title || info.title ? '' : styles.titleUntitled}`}
                title={heading}
              >
                {heading}
              </h3>
              <button
                type="button"
                onClick={() => handleEdit(entry.id)}
                className={styles.iconButton}
                title={t('Edit title, notes and tags')}
                aria-label={t('Edit details')}
              >
                <Pencil className={styles.tinyIcon} aria-hidden="true" />
              </button>
            </div>
            <p className={styles.meta}>{details.join(' · ')}</p>
          </div>

          <div className={styles.fenRow}>
            <code className={styles.fen}>{entry.fen}</code>
            <button
              type="button"
              onClick={handleCopy}
              className={styles.iconButton}
              title={copied ? t('Copied') : t('Copy FEN')}
              aria-label={t('Copy FEN to clipboard')}
            >
              {copied ? (
                <Check className={styles.copiedIcon} />
              ) : (
                <Copy className={styles.tinyIcon} />
              )}
            </button>
          </div>

          <CardBadges
            entry={entry}
            kind={info.kind}
            showStatus={activeTab !== 'archive'}
            isDraft={isDraft}
            onEdit={handleEdit}
          />

          {entry.note && <p className={styles.note}>{entry.note}</p>}

          <div className={styles.spacer} />

          <CardFooter
            entry={entry}
            archived={activeTab === 'archive'}
            timestamp={timestamp}
            formatDate={formatDate}
            formatTime={formatTime}
            onReactivate={handleReactivate}
            onDelete={handleDelete}
            onLoad={handleLoad}
            onToggleFavorite={handleToggleFavorite}
          />
        </div>
      </div>
    );
  }
);

FENHistoryGridItem.displayName = 'FENHistoryGridItem';
