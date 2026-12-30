import { memo, useEffect, useMemo, useRef, useState } from 'react';

import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { type TabType } from '@/views/history/hooks/useFenHistoryPage';
import styles from '@/views/history/styles/history-grid.module.scss';

import { type FenHistoryEntry, FenHistoryGridItem } from './FenHistoryGridItem';

interface FenHistoryGridProps {
  data: FenHistoryEntry[];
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

const PAGE_SIZE = 24;

export const FenHistoryGrid = memo(function FenHistoryGrid({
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
}: FenHistoryGridProps) {
  const [paging, setPaging] = useState({ key: resetKey, count: PAGE_SIZE });
  const visibleCount = paging.key === resetKey ? paging.count : PAGE_SIZE;
  const visible = useMemo(
    () => data.slice(0, visibleCount),
    [data, visibleCount]
  );
  const visibleFens = useMemo(() => visible.map(({ fen }) => fen), [visible]);
  const { pieceImages, isLoading } = usePieceImages(pieceStyle, {
    positions: visibleFens
  });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const hasMore = visibleCount < data.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setPaging({ key: resetKey, count: visibleCount + PAGE_SIZE });
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, resetKey]);

  return (
    <>
      <div className={styles.grid}>
        {visible.map((entry) => (
          <FenHistoryGridItem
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
        <div ref={sentinelRef} aria-hidden="true" className={styles.sentinel} />
      )}
    </>
  );
});
