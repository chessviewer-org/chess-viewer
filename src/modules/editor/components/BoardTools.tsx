import { positionPieceCounts } from 'problemist/fairy';
import {
  canShift,
  type MirrorAxis,
  type ShiftDirection,
  type Turn
} from 'problemist/fairy';
import { pieceCount } from 'problemist/popeye';
import { memo, useId, useRef } from 'react';

import {
  AlertTriangle,
  ArrowUpRight,
  Eraser,
  FlipHorizontal2,
  Highlighter,
  Move,
  Repeat2,
  RotateCcw,
  Trash2
} from '@/assets/icons';
import { type Label, t } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';
import type { BoardTool } from '@/modules/board/components/interactiveBoardTypes';
import { ToolMenu } from '@/modules/editor/components/ToolMenu';
import styles from '@/modules/editor/styles/board-tools.module.scss';

interface BoardToolsProps {
  board: ChessBoard;
  tool: BoardTool | null;
  enforcing: boolean;
  hasProblemSquareReferences: boolean;
  hasMarks: boolean;
  onToggleTool: (tool: BoardTool) => void;
  onMirror: (axis: MirrorAxis) => void;
  onRotate: (turn: Turn) => void;
  onShift: (direction: ShiftDirection) => void;
  onSwap: () => void;
  onReverse: () => void;
  onClearMarks: () => void;
}

const TOOLS = [
  {
    id: 'erase',
    label: 'Erase',
    Icon: Eraser,
    hint: 'Activate an occupied square to remove its piece. Press Escape to stop.'
  },
  {
    id: 'highlight',
    label: 'Highlight',
    Icon: Highlighter,
    hint: 'Activate a square to toggle its highlight.'
  },
  {
    id: 'arrow',
    label: 'Arrow',
    Icon: ArrowUpRight,
    hint: 'Drag between squares or choose the start and end separately. Repeat to remove an arrow. Right-drag also draws without this tool.'
  }
] as const;

const SQUARE_REFERENCE_NOTE =
  'Position actions edit the diagram. Review any square references in the problem text after editing.';
const EDITING_BLOCKED = 'Turn off Enforce chess rules to edit the position.';

const SHIFTS: ReadonlyArray<{
  id: ShiftDirection;
  label: Label;
}> = [
  { id: 'left', label: '← Left' },
  { id: 'right', label: '→ Right' },
  { id: 'up', label: '↑ Up' },
  { id: 'down', label: '↓ Down' },
  { id: 'up-left', label: '↖ Up-left' },
  { id: 'up-right', label: '↗ Up-right' },
  { id: 'down-left', label: '↙ Down-left' },
  { id: 'down-right', label: '↘ Down-right' }
];

export const BoardTools = memo(function BoardTools({
  board,
  tool,
  enforcing,
  hasProblemSquareReferences,
  hasMarks,
  onToggleTool,
  onMirror,
  onRotate,
  onShift,
  onSwap,
  onReverse,
  onClearMarks
}: BoardToolsProps) {
  const titleId = useId();
  const toolsRef = useRef<HTMLElement>(null);
  const { white, black, neutral } = positionPieceCounts(board);

  return (
    <section
      ref={toolsRef}
      aria-labelledby={titleId}
      className={styles.tools}
      data-keep-selection=""
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {t('Board tools')}
        </h2>
        {hasProblemSquareReferences && (
          <p className={styles.warning} title={t(SQUARE_REFERENCE_NOTE)}>
            <AlertTriangle aria-hidden="true" />
            <span className="sr-only">{t(SQUARE_REFERENCE_NOTE)}</span>
          </p>
        )}
        <p
          className={styles.count}
          title={t('Piece count: white + black, then neutral when present.')}
        >
          <span aria-hidden="true">{pieceCount(board)}</span>
          <span className="sr-only">
            {neutral
              ? t('{white} white, {black} black, {neutral} neutral pieces', {
                  white,
                  black,
                  neutral
                })
              : t('{white} white, {black} black pieces', { white, black })}
          </span>
        </p>
      </div>
      <div className={styles.controls}>
        <div
          role="group"
          aria-label={t('Drawing modes')}
          className={styles.group}
        >
          {TOOLS.map(({ id, label, Icon, hint }) => (
            <button
              key={id}
              type="button"
              className={styles.button}
              data-tool={id}
              aria-pressed={tool === id}
              disabled={enforcing && id === 'erase'}
              title={enforcing && id === 'erase' ? t(EDITING_BLOCKED) : t(hint)}
              onClick={() => onToggleTool(id)}
            >
              <Icon aria-hidden="true" />
              <span className={styles.label}>{t(label)}</span>
            </button>
          ))}
          <button
            type="button"
            className={styles.button}
            disabled={!hasMarks}
            title={t('Remove every highlight and arrow from the board.')}
            onClick={onClearMarks}
          >
            <Trash2 aria-hidden="true" />
            <span className={styles.label}>{t('Clear marks')}</span>
          </button>
        </div>
        <div
          role="group"
          aria-label={t('Position actions')}
          className={styles.group}
        >
          <ToolMenu
            label={t('Mirror')}
            boundaryRef={toolsRef}
            Icon={FlipHorizontal2}
            hint={
              enforcing
                ? t(EDITING_BLOCKED)
                : t('Reflect the diagram across an axis.')
            }
            disabled={enforcing}
            items={[
              {
                id: 'left-right',
                label: t('Left–right'),
                hint: t('Reflect across the line between files d and e.'),
                onSelect: () => onMirror('left-right')
              },
              {
                id: 'up-down',
                label: t('Up–down'),
                hint: t('Reflect across the line between ranks 4 and 5.'),
                onSelect: () => onMirror('up-down')
              },
              {
                id: 'a8-h1',
                label: t('Diagonal a8–h1'),
                hint: t('Reflect across the diagonal from a8 to h1.'),
                onSelect: () => onMirror('a8-h1')
              },
              {
                id: 'a1-h8',
                label: t('Diagonal a1–h8'),
                hint: t('Reflect across the diagonal from a1 to h8.'),
                onSelect: () => onMirror('a1-h8')
              }
            ]}
          />
          <ToolMenu
            label={t('Rotate')}
            boundaryRef={toolsRef}
            Icon={RotateCcw}
            hint={
              enforcing
                ? t(EDITING_BLOCKED)
                : t('Rotate the diagram around the centre.')
            }
            disabled={enforcing}
            items={[
              {
                id: 'left',
                label: t('90° left'),
                hint: t('Turn the diagram 90° to the left.'),
                onSelect: () => onRotate('left')
              },
              {
                id: 'half',
                label: '180°',
                hint: t('Turn the diagram upside down.'),
                onSelect: () => onRotate('half')
              },
              {
                id: 'right',
                label: t('90° right'),
                hint: t('Turn the diagram 90° to the right.'),
                onSelect: () => onRotate('right')
              }
            ]}
          />
          <ToolMenu
            label={t('Shift')}
            boundaryRef={toolsRef}
            Icon={Move}
            hint={
              enforcing
                ? t(EDITING_BLOCKED)
                : t('Shift one square from White’s perspective.')
            }
            disabled={enforcing}
            items={SHIFTS.map(({ id, label }) => {
              const fits = canShift(board, id);
              return {
                id,
                label: t(label),
                hint: fits
                  ? t(`Shift the diagram one square ${id}.`)
                  : t('A piece or diagram symbol would leave the board.'),
                disabled: !fits,
                onSelect: () => onShift(id)
              };
            })}
          />
          <ToolMenu
            label={t('Colours')}
            boundaryRef={toolsRef}
            Icon={Repeat2}
            hint={
              enforcing
                ? t(EDITING_BLOCKED)
                : t('Exchange white and black pieces.')
            }
            disabled={enforcing}
            items={[
              {
                id: 'swap',
                label: t('Swap in place'),
                hint: t(
                  'Swap white and black on the same squares. Neutral pieces keep their colour.'
                ),
                onSelect: onSwap
              },
              {
                id: 'reverse',
                label: t('Reverse colours'),
                hint: t(
                  'Reflect ranks and swap colours so a white piece on a1 becomes a black piece on a8. The side to move changes too.'
                ),
                onSelect: onReverse
              }
            ]}
          />
        </div>
      </div>
    </section>
  );
});
