import { memo, useEffect, useMemo, useRef, useState } from 'react';

import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { type TabType } from '@/views/history/hooks/useFENHistoryPage';
import styles from '@/views/history/styles/history-grid.module.scss';

import { type FENHistoryEntry, FENHistoryGridItem } from './FENHistoryGridItem';

// Types
interface FENHistoryGridProps {
  data: FENHistoryEntry[];
  resetKey: string;
  selectedIds: ReadonlySet<number>;
  activeTab: TabType;
  lightSquare: string;
  darkSquare: string;
  pieceStyle: string;
  formatDate: (ts: number) => string;
  formatTime: (ts: number) => string;
  handleReactivate: (id: number) => void;
  handleDelete: (id: number) => void;
  handleLoad: (fen: string) => void;
  handleToggleFavorite: (id: number) => void;
  handleSelect: (id: number) => void;
  handleEdit: (id: number) => void;
}

// Constants
const PAGE_SIZE = 24;

export const FENHistoryGrid = memo(function FENHistoryGrid({
  data,
  resetKey,
  selectedIds,
  activeTab,
  lightSquare,
  darkSquare,
  pieceStyle,
  formatDate,
  formatTime,
  handleReactivate,
  handleDelete,
  handleLoad,
  handleToggleFavorite,
  handleSelect,
  handleEdit
}: FENHistoryGridProps) {
  // Load artwork only for the history cards currently rendered.
  const [paging, setPaging] = useState({ key: resetKey, count: PAGE_SIZE });
  const visibleCount = paging.key === resetKey ? paging.count : PAGE_SIZE;
  const visibleFens = useMemo(
    () => data.slice(0, visibleCount).map((entry) => entry.fen),
    [data, visibleCount]
  );
  const { pieceImages, isLoading } = usePieceImages(pieceStyle, {
    positions: visibleFens
  });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const hasMore = visibleCount < data.length;

  useEffect(() => {
    if (!hasMore) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPaging((current) => ({
            key: resetKey,
            count: Math.min(
              (current.key === resetKey ? current.count : PAGE_SIZE) +
                PAGE_SIZE,
              data.length
            )
          }));
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, data.length, resetKey]);

  return (
    <>
      <div className={styles['grid']}>
        {data.slice(0, visibleCount).map((entry) => (
          <FENHistoryGridItem
            key={entry.id}
            entry={entry}
            selected={selectedIds.has(entry.id)}
            activeTab={activeTab}
            lightSquare={lightSquare}
            darkSquare={darkSquare}
            pieceImages={pieceImages}
            piecesLoading={isLoading}
            formatDate={formatDate}
            formatTime={formatTime}
            handleReactivate={handleReactivate}
            handleDelete={handleDelete}
            handleLoad={handleLoad}
            handleToggleFavorite={handleToggleFavorite}
            handleSelect={handleSelect}
            handleEdit={handleEdit}
          />
        ))}
      </div>
      {hasMore && (
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className={styles['sentinel']}
        />
      )}
    </>
  );
});
