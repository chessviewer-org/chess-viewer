import { Fragment } from 'react';

import { X } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisNode } from '@/modules/analysis/tree/model';
import {
  draftAnchor,
  historyRows,
  turnBefore
} from '@/modules/analysis/tree/presentation';

import { HistoryMove, type LineProps } from './HistoryMove';

function VariationDraft({
  tree,
  move,
  onCancel
}: {
  tree: LineProps['tree'];
  move: number;
  onCancel: (() => void) | undefined;
}) {
  const turn = turnBefore(tree, tree.nodes[move]!);
  return (
    <div
      className={styles.historyDraft}
      role="group"
      aria-label={t('New variation')}
    >
      <span className={styles.historyDraftNumber}>
        {turn.number}
        {turn.side === 'black' ? '…' : '.'}
      </span>
      <span className={styles.historyDraftText} role="status">
        {t('Play a move to start this line')}
      </span>
      <button
        type="button"
        className={styles.historyDraftCancel}
        aria-label={t('Cancel new variation')}
        title={t('Cancel new variation')}
        onClick={onCancel}
      >
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

function InlineHistoryLine({
  tree,
  start,
  onSelect,
  openMenuId,
  onMenu,
  evaluation,
  draftMove,
  onCancelDraft
}: LineProps) {
  const anchor = draftAnchor(tree, draftMove);
  const nodes: AnalysisNode[] = [];
  let id: number | undefined = start;
  while (id !== undefined) {
    const node: AnalysisNode = tree.nodes[id]!;
    nodes.push(node);
    id = node.children[0];
  }
  return (
    <div className={styles.historyInlineLine}>
      {nodes.map((node, index) => {
        const parent = tree.nodes[node.parent!]!;
        const siblings =
          parent.children[0] === node.id ? parent.children.slice(1) : [];
        const turn = turnBefore(tree, node);
        const previous = nodes[index - 1];
        const previousParent =
          previous === undefined || previous.parent === null
            ? undefined
            : tree.nodes[previous.parent];
        const interrupted =
          previous?.note.kind !== 'move' ||
          (!!previousParent &&
            previousParent.children[0] === previous?.id &&
            previousParent.children.length > 1);
        const prefix =
          node.note.kind === 'move' &&
          (turn.side === 'white' || index === 0 || interrupted)
            ? `${turn.number}${turn.side === 'black' ? '…' : '.'}`
            : undefined;
        return (
          <Fragment key={node.id}>
            {node.note.kind !== 'position' && (
              <HistoryMove
                inline={node.note.kind === 'move'}
                prefix={prefix}
                evaluation={evaluation}
                tree={tree}
                node={node}
                onSelect={onSelect}
                openMenuId={openMenuId}
                onMenu={onMenu}
              />
            )}
            {siblings.map((branch) => (
              <div
                key={branch}
                className={styles.historyBranch}
                role="group"
                aria-label={t('Variation')}
              >
                <InlineHistoryLine
                  tree={tree}
                  start={branch}
                  onSelect={onSelect}
                  openMenuId={openMenuId}
                  onMenu={onMenu}
                  evaluation={evaluation}
                  draftMove={draftMove}
                  onCancelDraft={onCancelDraft}
                />
              </div>
            ))}
            {node.id === anchor && draftMove !== undefined && (
              <VariationDraft
                tree={tree}
                move={draftMove}
                onCancel={onCancelDraft}
              />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export function HistoryLine({
  tree,
  start,
  onSelect,
  openMenuId,
  onMenu,
  evaluation,
  draftMove,
  onCancelDraft
}: LineProps) {
  return (
    <div dir="ltr" className={styles.historyLine}>
      {historyRows(tree, start, draftMove).map((row) =>
        row.kind === 'draft' ? (
          <VariationDraft
            key="variation-draft"
            tree={tree}
            move={row.move}
            onCancel={onCancelDraft}
          />
        ) : row.kind === 'branch' ? (
          <div
            key={`branch-${row.start}`}
            className={styles.historyBranch}
            role="group"
            aria-label={t('Variation')}
          >
            <InlineHistoryLine
              evaluation={evaluation}
              tree={tree}
              start={row.start}
              onSelect={onSelect}
              openMenuId={openMenuId}
              onMenu={onMenu}
              draftMove={draftMove}
              onCancelDraft={onCancelDraft}
            />
          </div>
        ) : row.kind === 'edit' ? (
          <HistoryMove
            evaluation={evaluation}
            key={row.node.id}
            tree={tree}
            node={row.node}
            onSelect={onSelect}
            openMenuId={openMenuId}
            onMenu={onMenu}
          />
        ) : (
          <div
            key={row.white?.id ?? row.black!.id}
            className={styles.historyRow}
            data-move-number={row.number}
          >
            <span className={styles.historyNumber}>
              {row.number}
              {row.white ? '.' : '…'}
            </span>
            <div>
              {row.white && (
                <HistoryMove
                  evaluation={evaluation}
                  tree={tree}
                  node={row.white}
                  onSelect={onSelect}
                  openMenuId={openMenuId}
                  onMenu={onMenu}
                />
              )}
            </div>
            <div>
              {row.black && (
                <HistoryMove
                  evaluation={evaluation}
                  tree={tree}
                  node={row.black}
                  onSelect={onSelect}
                  openMenuId={openMenuId}
                  onMenu={onMenu}
                />
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
