import { type KeyboardEvent, useRef } from 'react';
import { createPortal } from 'react-dom';

import { t } from '@/lib/language/translate';
import { moveFocus } from '@/lib/platform/menuNavigation';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { isMainlineNode } from '@/modules/analysis/tree/navigation';
import { nodeAt } from '@/modules/analysis/tree/nodes';
import type { HistoryAction } from '@/modules/analysis/tree/treeEdits';

import { AnnotateSubmenu } from './AnnotateSubmenu';
import { useMenuDismiss } from './hooks/useMenuDismiss';
import { useMoveMenuPosition } from './hooks/useMoveMenuPosition';

export interface MoveMenuAnchor {
  id: number;
  trigger: HTMLButtonElement;
}

interface MoveContextMenuProps {
  anchor: MoveMenuAnchor;
  tree: AnalysisTree;
  onClose: () => void;
  onEdit: (action: HistoryAction) => void;
  onVariation: (id: number) => void;
  canRestore: boolean;
  onRestore: () => void;
}

export function MoveContextMenu({
  anchor,
  tree,
  onClose,
  onEdit,
  onVariation,
  canRestore,
  onRestore
}: MoveContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const node = nodeAt(tree, anchor.id);
  const close = () => {
    onClose();
    requestAnimationFrame(() => {
      if (anchor.trigger.isConnected)
        anchor.trigger.focus({ preventScroll: true });
    });
  };
  useMoveMenuPosition(ref, anchor.trigger, onClose);
  useMenuDismiss(ref, anchor.trigger, onClose);
  const run = (action: HistoryAction) => {
    onEdit(action);
    close();
  };
  const keyboard = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Tab') {
      anchor.trigger.focus({ preventScroll: true });
      onClose();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (ref.current && moveFocus(ref.current, event.key))
      event.preventDefault();
  };
  const parent = node.parent === null ? undefined : tree.nodes[node.parent];
  return createPortal(
    <div
      ref={ref}
      className={styles.moveMenu}
      role="menu"
      tabIndex={-1}
      aria-label={t('Actions for {move}', { move: node.note.text })}
      onKeyDown={keyboard}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        onClick={() => {
          onVariation(node.id);
          close();
        }}
      >
        {t('New variation line')}
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={!parent || isMainlineNode(tree, node.id)}
        onClick={() => run({ type: 'promote', id: node.id })}
      >
        {t('Promote to main line')}
      </button>
      <hr />
      <AnnotateSubmenu
        current={node.annotation}
        disabled={node.note.kind !== 'move'}
        onSelect={(annotation) =>
          run({
            type: 'annotate',
            id: node.id,
            ...(annotation && { annotation })
          })
        }
      />
      <hr />
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={node.id === 0}
        data-danger
        onClick={() => run({ type: 'delete', id: node.id })}
      >
        {t('Delete move and continuation')}
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={node.id === 0}
        data-danger
        onClick={() => run({ type: 'deleteBefore', id: node.id })}
      >
        {t('Delete moves before this')}
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={node.children.length === 0}
        data-danger
        onClick={() => run({ type: 'deleteAfter', id: node.id })}
      >
        {t('Delete moves after this')}
      </button>
      <hr />
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={!canRestore}
        onClick={() => {
          onRestore();
          close();
        }}
      >
        {t('Restore last edit')}
      </button>
    </div>,
    document.body
  );
}
