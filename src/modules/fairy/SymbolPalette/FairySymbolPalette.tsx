import { parseCellCode, symbolCell } from 'problemist/fairy';
import { parseNamedCell } from 'problemist/fairy';
import {
  FAIRY_ROTATIONS,
  type FairyColor,
  type FairyRotation
} from 'problemist/fairy';
import { memo, useId, useState } from 'react';

import { ChevronDown } from '@/assets/icons';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { usePagination } from '@/lib/hooks/usePagination';
import { useVisited } from '@/lib/hooks/useVisited';
import { t } from '@/lib/language/translate';
import { getPieceKey } from '@/lib/pieces/pieceUtils';
import type { BoardCell } from '@/lib/types';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { usePaletteKeyboard } from '@/modules/board/PiecePalette/hooks/usePaletteKeyboard';
import type { PaletteGroup } from '@/modules/board/PiecePalette/PiecePalette';
import { FairyCatalogue } from '@/modules/fairy/FairyCatalogue';
import { RadioSegments } from '@/modules/fairy/RadioSegments';
import styles from '@/modules/fairy/styles/fairy-catalogue.module.scss';

import {
  asColor,
  COLOR_OPTIONS,
  entry,
  MARKERS,
  type PaletteTab,
  pieceGroups
} from './fairyPaletteModel';
import { PaletteTabs } from './PaletteTabs';
import palette from './styles/fairy-palette.module.scss';
import { SymbolPages } from './SymbolPages';

export interface FairySymbolPaletteProps {
  pieceStyle: string;
  selectedPiece: BoardCell | null;
  onSelect: (piece: BoardCell) => void;
  onKeyboardPick: (piece: BoardCell) => void;
}

const swatches = {
  w: palette.dotWhite,
  b: palette.dotBlack,
  n: palette.dotNeutral
};
const colorOptions = () =>
  COLOR_OPTIONS.map(({ value, label }) => ({
    value,
    label: (
      <span
        className={`${palette.colorSwatch} ${swatches[value]}`}
        aria-hidden="true"
      />
    ),
    ariaLabel: t(label),
    title: t(label)
  }));

export const FairySymbolPalette = memo(function FairySymbolPalette({
  pieceStyle,
  selectedPiece,
  onSelect,
  onKeyboardPick
}: FairySymbolPaletteProps) {
  const id = useId();
  const pager = usePagination(4, 2);
  const [storedTab, setTab] = useLocalStorage<string>(
    'fairy-palette-tab',
    'symbols'
  );
  const [storedRotation, setRotation] = useLocalStorage<number>(
    'fairy-palette-rotation',
    0
  );
  const [storedMarkerColor, setMarkerColor] = useLocalStorage<string>(
    'fairy-marker-color',
    'w'
  );
  const [storedNamedColor, setNamedColor] = useLocalStorage<string>(
    'fairy-named-color',
    'w'
  );
  const tab: PaletteTab = storedTab === 'named' ? 'named' : 'symbols';
  const visited = useVisited(tab);
  const rotation =
    FAIRY_ROTATIONS.find((value) => value === storedRotation) ?? 0;
  const markerColor = asColor(storedMarkerColor);
  const namedColor = asColor(storedNamedColor);

  const keyboardPick = (piece: BoardCell) => {
    const code = parseCellCode(getPieceKey(piece) ?? '');
    if (code) {
      pager.goTo(code.color === 'n' || MARKERS.includes(code.type) ? 1 : 0);
      setRotation(code.rotation);
      setMarkerColor(code.color);
      setNamedColor(code.color);
    }
    onKeyboardPick(piece);
  };
  const namedKeyboardPick = usePaletteKeyboard({
    selected: selectedPiece,
    fairy: true,
    enabled: tab === 'named',
    onPick: keyboardPick
  });

  function restyle(nextMarkerColor: FairyColor, nextRotation: FairyRotation) {
    setMarkerColor(nextMarkerColor);
    setRotation(nextRotation);
    if (!selectedPiece || parseNamedCell(selectedPiece)) return;
    const code = parseCellCode(getPieceKey(selectedPiece) ?? '');
    if (!code) return;
    const next = symbolCell(
      MARKERS.includes(code.type) ? nextMarkerColor : code.color,
      code.type,
      nextRotation
    );
    if (next !== selectedPiece) onSelect(next);
  }

  const groups: PaletteGroup[] = [
    ...pieceGroups(rotation),
    {
      label: t('Markers'),
      entries: MARKERS.map((type) => entry(markerColor, type, rotation))
    }
  ];
  const { pieceImages, error } = usePieceImages(pieceStyle, {
    board: groups.map(({ entries }) => entries.map(({ piece }) => piece))
  });
  const named = tab === 'named';
  const [rotationDraft, setRotationDraft] = useState<string | null>(null);
  const rotationIndex = FAIRY_ROTATIONS.indexOf(rotation);

  return (
    <div
      className={palette.root}
      data-keep-selection=""
      data-named-palette={named || undefined}
    >
      <div className={palette.header}>
        <PaletteTabs id={id} active={tab} onSelect={setTab} />
        {named ? (
          <RadioSegments
            label={t('Named piece colour')}
            value={namedColor}
            options={colorOptions()}
            onChange={setNamedColor}
          />
        ) : (
          <div className={palette.rotation}>
            <input
              aria-label={t('Rotation in degrees')}
              type="number"
              min={FAIRY_ROTATIONS[0]}
              max={FAIRY_ROTATIONS.at(-1)}
              step={FAIRY_ROTATIONS[1]}
              value={rotationDraft ?? rotation}
              onInput={(event) => {
                const { value, valueAsNumber } = event.currentTarget;
                const next = FAIRY_ROTATIONS.find(
                  (angle) => angle === valueAsNumber
                );
                setRotationDraft(next === undefined ? value : null);
                if (next !== undefined) restyle(markerColor, next);
              }}
              onBlur={(event) => {
                const { valueAsNumber } = event.currentTarget;
                setRotationDraft(null);
                if (!Number.isFinite(valueAsNumber)) return;
                const step = 360 / FAIRY_ROTATIONS.length;
                const snapped = FAIRY_ROTATIONS.find(
                  (angle) =>
                    angle ===
                    (((Math.round(valueAsNumber / step) * step) % 360) + 360) %
                      360
                );
                if (snapped !== undefined && snapped !== rotation)
                  restyle(markerColor, snapped);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
            <span aria-hidden="true">°</span>
            <div className={palette.rotationSteps}>
              {[1, -1].map((direction) => {
                const next = FAIRY_ROTATIONS[rotationIndex + direction];
                return (
                  <button
                    key={direction}
                    type="button"
                    aria-label={
                      direction === 1
                        ? t('Increase rotation')
                        : t('Decrease rotation')
                    }
                    disabled={next === undefined}
                    onClick={() => {
                      setRotationDraft(null);
                      if (next !== undefined) restyle(markerColor, next);
                    }}
                  >
                    <ChevronDown aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <SymbolPages
        id={id}
        hidden={named}
        pager={pager}
        groups={groups}
        markerControls={
          <RadioSegments
            label={t('Marker colour')}
            value={markerColor}
            options={colorOptions()}
            onChange={(color) => restyle(color, rotation)}
          />
        }
        error={error}
        pieceImages={pieceImages}
        selectedPiece={selectedPiece}
        onSelect={onSelect}
        onKeyboardPick={keyboardPick}
      />
      <div
        role="tabpanel"
        id={`${id}-named-panel`}
        aria-labelledby={`${id}-named-tab`}
        hidden={!named}
        className={palette.namedPanel}
      >
        {visited('named') && (
          <div className={styles.namedLayout}>
            <FairyCatalogue
              color={namedColor}
              selectedPiece={selectedPiece}
              onSelect={onSelect}
              onKeyboardPick={namedKeyboardPick}
            />
          </div>
        )}
      </div>
    </div>
  );
});

FairySymbolPalette.displayName = 'FairySymbolPalette';
