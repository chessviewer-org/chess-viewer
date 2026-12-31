import type { KeyboardEvent, MouseEvent } from 'react';

import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisNode, AnalysisTree } from '@/modules/analysis/tree/model';
import { classNames } from '@/ui/classNames';

import { ANNOTATION_TONES } from './annotationLabels';
import type { MoveMenuAnchor } from './MoveContextMenu';

export interface LineProps {
  evaluation?: string | undefined;
  tree: AnalysisTree;
  start: number;
  onSelect: (id: number) => void;
  openMenuId: number | undefined;
  onMenu: (anchor: MoveMenuAnchor) => void;
  draftMove?: number | undefined;
  onCancelDraft?: (() => void) | undefined;
}

export function HistoryMove({
  prefix,
  inline = false,
  evaluation,
  tree,
  node,
  onSelect,
  openMenuId,
  onMenu
}: Omit<LineProps, 'start' | 'draftMove' | 'onCancelDraft'> & {
  node: AnalysisNode;
  prefix?: string | undefined;
  inline?: boolean;
}) {
  const openMenu = (
    event: MouseEvent<HTMLButtonElement> | KeyboardEvent<HTMLButtonElement>
  ) => {
    if (!window.matchMedia('(any-pointer: fine)').matches) return;
    event.preventDefault();
    onMenu({ id: node.id, trigger: event.currentTarget });
  };

  return (
    <button
      type="button"
      className={classNames(
        styles.historyMove,
        inline && styles.historyInlineMove
      )}
      data-analysis-node={node.id}
      data-tone={node.annotation && ANNOTATION_TONES[node.annotation]}
      data-active={tree.current === node.id}
      data-native={!!node.note.move && !node.note.move.fen}
      aria-current={tree.current === node.id ? 'step' : undefined}
      aria-haspopup="menu"
      aria-label={`${node.note.description}${node.annotation ? ` ${node.annotation}` : ''}`}
      title={node.note.description}
      aria-expanded={openMenuId === node.id}
      onClick={() => onSelect(node.id)}
      onContextMenu={(event) => {
        const nativeEvent = event.nativeEvent;
        if ('pointerType' in nativeEvent && nativeEvent.pointerType === 'touch')
          return;
        openMenu(event);
      }}
      onKeyDown={(event) => {
        if (
          event.key === 'ContextMenu' ||
          (event.shiftKey && event.key === 'F10')
        )
          openMenu(event);
      }}
    >
      {prefix && (
        <span className={styles.historyVariationNumber}>{prefix}</span>
      )}
      {node.note.text}
      {node.annotation && (
        <span className={styles.historyAnnotation}>{node.annotation}</span>
      )}
      {tree.current === node.id && evaluation && (
        <span className={styles.historyEvaluation}>{evaluation}</span>
      )}
    </button>
  );
}
