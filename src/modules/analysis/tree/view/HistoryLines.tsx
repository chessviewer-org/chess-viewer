import { Fragment } from 'react';

import { X } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import {
  branchesBeside,
  lineFrom,
  nodeAt
} from '@/modules/analysis/tree/nodes';
import {
  draftAnchor,
  historyRows,
  turnBefore
} from '@/modules/analysis/tree/presentation';

import { HistoryMove, type LineProps } from './HistoryMove';

interface VariationDraftProps {
  tree: LineProps['tree'];
  move: number;
  onCancel: (() => void) | undefined;
}

function VariationDraft({ tree, move, onCancel }: VariationDraftProps) {
  const turn = turnBefore(tree, nodeAt(tree, move));
  return (
    <div
      className={styles.historyDraft}
      role="group"
      aria-label={t('New variation')}
    >
      <span className={styles.historyDraftNumber}>
        {turn.number}
        {turn.slot === 'second' ? '…' : '.'}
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
  const nodes = lineFrom(tree, start);
  return (
    <div className={styles.historyInlineLine}>
      {nodes.map((node, index) => {
        const turn = turnBefore(tree, node);
        const previous = nodes[index - 1];
        const interrupted =
          !previous || branchesBeside(tree, previous).length > 0;
        const prefix =
          turn.slot === 'first' || interrupted
            ? `${turn.number}${turn.slot === 'second' ? '…' : '.'}`
            : undefined;
        return (
          <Fragment key={node.id}>
            <HistoryMove
              inline
              prefix={prefix}
              evaluation={evaluation}
              tree={tree}
              node={node}
              onSelect={onSelect}
              openMenuId={openMenuId}
              onMenu={onMenu}
            />
            {branchesBeside(tree, node).map((branch) => (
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
        ) : (
          <div
            key={row.first?.id ?? row.second?.id}
            className={styles.historyRow}
            data-move-number={row.number}
          >
            <span className={styles.historyNumber}>
              {row.number}
              {row.first ? '.' : '…'}
            </span>
            <div>
              {row.first && (
                <HistoryMove
                  evaluation={evaluation}
                  tree={tree}
                  node={row.first}
                  onSelect={onSelect}
                  openMenuId={openMenuId}
                  onMenu={onMenu}
                />
              )}
            </div>
            <div>
              {row.second && (
                <HistoryMove
                  evaluation={evaluation}
                  tree={tree}
                  node={row.second}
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
