import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { SlidersHorizontal } from '@/assets/icons';
import {
  availablePositionRights,
  CASTLING_RIGHTS,
  positionDetailsMetadata,
  readPositionDetails
} from '@/components/interactions/Editor/positionDetails';
import type { Color } from '@/engines/rules/pieces';
import uiStyles from '@/shared/styles/ui.module.scss';
import type { ChessBoard } from '@/shared/types';
import { Checkbox } from '@/shared/ui/Checkbox';
import { CustomSelect } from '@/shared/ui/CustomSelect';
import { Segmented } from '@/shared/ui/form/Segmented';
import { ModalShell } from '@/shared/ui/Modal/ModalShell';

import styles from './styles/position-details.module.scss';

interface PositionDetailsProps {
  fen: string;
  board: ChessBoard;
  onApply: (metadata: string) => void;
  onClose: () => void;
}

const SIDES = [
  { value: 'w', label: 'White' },
  { value: 'b', label: 'Black' }
] as const;

export function PositionDetails({
  fen,
  board,
  onApply,
  onClose
}: PositionDetailsProps) {
  const current = readPositionDetails(fen);
  const [turn, setTurn] = useState<Color>(current.turn);
  const [castling, setCastling] = useState(current.castling);
  const [enPassant, setEnPassant] = useState(current.enPassant);
  const available = availablePositionRights(board, turn);
  const metadata = positionDetailsMetadata(
    board,
    current,
    turn,
    castling,
    enPassant
  );
  const changed =
    metadata !==
    [
      current.turn,
      current.castling,
      current.enPassant,
      current.halfmove,
      current.fullmove
    ].join(' ');

  useLayoutEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.isComposing &&
        !event.defaultPrevented
      ) {
        event.preventDefault();
        onClose();
      }
      event.stopPropagation();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return createPortal(
    <ModalShell
      isOpen
      onClose={onClose}
      title="Position Details"
      icon={SlidersHorizontal}
    >
      <div className={styles.root}>
        {current.composition && (
          <p className={styles.note}>
            These fields are saved with the diagram. Popeye uses the stipulation
            and options from the Problem tab.
          </p>
        )}
        <Segmented
          label="Side to move"
          value={turn}
          options={SIDES}
          onChange={(side) => {
            if (side === turn) return;
            setTurn(side);
            setEnPassant('-');
          }}
        />
        <fieldset className={styles.rights}>
          <legend>Castling rights</legend>
          {CASTLING_RIGHTS.map(({ key, label }) => (
            <Checkbox
              key={key}
              label={label}
              checked={
                available.castling.includes(key) && castling.includes(key)
              }
              disabled={!available.castling.includes(key)}
              onChange={({ currentTarget }) => {
                setCastling(
                  currentTarget.checked
                    ? castling + key
                    : castling.replace(key, '')
                );
              }}
            />
          ))}
        </fieldset>
        <CustomSelect
          label="En passant target"
          value={available.enPassant.includes(enPassant) ? enPassant : '-'}
          options={[
            { value: '-', label: 'None' },
            ...available.enPassant.map((square) => ({
              value: square,
              label: square
            }))
          ]}
          onChange={setEnPassant}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={`${uiStyles.btnSecondary} ${styles.cancel}`}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className={uiStyles.btnPrimary}
            disabled={!changed}
            onClick={() => onApply(metadata)}
          >
            Apply
          </button>
        </div>
      </div>
    </ModalShell>,
    document.body
  );
}
