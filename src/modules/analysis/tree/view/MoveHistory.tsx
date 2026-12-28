import { useCallback, useRef, useState } from 'react';

import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { variationStartNode } from '@/modules/analysis/tree/navigation';
import { nodeAt } from '@/modules/analysis/tree/nodes';
import type { HistoryAction } from '@/modules/analysis/tree/operations';

import { HistoryControls } from './HistoryControls';
import { HistoryLine } from './HistoryLines';
import { useRevealActiveMove } from './hooks/useRevealActiveMove';
import { MoveContextMenu, type MoveMenuAnchor } from './MoveContextMenu';

export interface MoveHistoryProps {
  active: boolean;
  evaluation?: string | undefined;
  tree: AnalysisTree;
  onSelect: (id: number) => void;
  onEdit: (action: HistoryAction) => void;
  canRestore: boolean;
  onRestore: () => void;
}

export function MoveHistory({
  evaluation,
  active,
  tree,
  onSelect,
  onEdit,
  canRestore,
  onRestore
}: MoveHistoryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<MoveMenuAnchor | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const [pendingDraft, setPendingDraft] = useState<number | null>(null);
  const draftMove =
    pendingDraft !== null && tree.nodes[pendingDraft]?.parent === tree.current
      ? pendingDraft
      : undefined;
  if (pendingDraft !== null && draftMove === undefined) setPendingDraft(null);
  if (!active && menu) setMenu(null);
  useRevealActiveMove(scrollRef, active, tree.current);
  const [start] = nodeAt(tree, 0).children;
  return (
    <section
      className={styles.history}
      aria-label={t('Moves and variations')}
      data-analysis-history=""
    >
      <div
        ref={scrollRef}
        className={styles.historyScroll}
        data-analysis-scroll=""
      >
        {start !== undefined && (
          <HistoryLine
            evaluation={evaluation}
            tree={tree}
            start={start}
            openMenuId={menu?.id}
            onSelect={(id) => {
              closeMenu();
              onSelect(id);
            }}
            onMenu={setMenu}
            draftMove={draftMove}
            onCancelDraft={() => {
              if (draftMove !== undefined) onSelect(draftMove);
            }}
          />
        )}
      </div>
      <HistoryControls tree={tree} onSelect={onSelect} />
      {active && menu && tree.nodes[menu.id] && (
        <MoveContextMenu
          key={menu.id}
          anchor={menu}
          tree={tree}
          onClose={closeMenu}
          onEdit={onEdit}
          onVariation={(id) => {
            setPendingDraft(id);
            onSelect(variationStartNode(tree, id));
          }}
          canRestore={canRestore}
          onRestore={onRestore}
        />
      )}
    </section>
  );
}
