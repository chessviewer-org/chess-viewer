import { type KeyboardEvent, useRef } from 'react';
import { createPortal } from 'react-dom';

import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import type {
  AnalysisNode,
  AnalysisTree
} from '@/components/interactions/Analysis/tree/model';
import { isMainlineNode } from '@/components/interactions/Analysis/tree/navigation';
import type { HistoryAction } from '@/components/interactions/Analysis/tree/operations';

import { AnnotateSubmenu } from './AnnotateSubmenu';
import { useMenuDismiss } from './hooks/useMenuDismiss';
import { useMoveMenuPosition } from './hooks/useMoveMenuPosition';
import { moveFocus } from './menuNavigation';

export interface MoveMenuAnchor {
  id: number;
  trigger: HTMLButtonElement;
}

export function MoveContextMenu({
  anchor,
  tree,
  onClose,
  onEdit,
  onVariation,
  canRestore,
  onRestore
}: {
  anchor: MoveMenuAnchor;
  tree: AnalysisTree;
  onClose: () => void;
  onEdit: (action: HistoryAction) => void;
  onVariation: (id: number) => void;
  canRestore: boolean;
  onRestore: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const node: AnalysisNode = tree.nodes[anchor.id]!;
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
      aria-label={`Actions for ${node.note.text}`}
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
        New variation line
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={!parent || isMainlineNode(tree, node.id)}
        onClick={() => run({ type: 'promote', id: node.id })}
      >
        Promote to main line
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
        onClick={() => run({ type: 'delete', id: node.id })}
      >
        Delete move and continuation
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={node.id === 0}
        onClick={() => run({ type: 'deleteBefore', id: node.id })}
      >
        Delete moves before this
      </button>
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={!node.children.length}
        onClick={() => run({ type: 'deleteAfter', id: node.id })}
      >
        Delete moves after this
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
        Restore last edit
      </button>
    </div>,
    document.body
  );
}
