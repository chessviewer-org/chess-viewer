import type { StudioSettings } from '@/pages/LatexPage/utils/latexProject';
import { Switch } from '@/shared/ui/Switch';

import styles from './styles/settings-panel.module.scss';

interface Props {
  settings: StudioSettings;
  onChange: (patch: Partial<StudioSettings>) => void;
}

export function LayoutSwitches({ settings, onChange }: Props) {
  const isDiagram = settings.latexPackage === 'diagram';
  const isChessboard = settings.latexPackage === 'chessboard';
  return (
    <div className={styles.switches}>
      <Switch
        label="Number the diagrams"
        description="Print No. 1, No. 2, … above each board."
        checked={settings.numbering}
        onChange={(numbering) => onChange({ numbering })}
      />
      <Switch
        label="Solutions section"
        description="List every solution you entered at the end."
        checked={settings.solutions}
        onChange={(solutions) => onChange({ solutions })}
      />
      {isDiagram ? (
        <p className={styles.hint}>
          Problem diagrams always print White at the bottom, without
          coordinates, with the piece count beside the stipulation.
        </p>
      ) : (
        <>
          <Switch
            label="Coordinates"
            description="Show file letters and rank numbers."
            checked={settings.showCoords}
            onChange={(showCoords) => onChange({ showCoords })}
          />
          {isChessboard && (
            <Switch
              label="Side-to-move marker"
              description="A small square beside the board shows who is to move."
              checked={settings.showMover}
              onChange={(showMover) => onChange({ showMover })}
            />
          )}
          <Switch
            label="Piece count"
            description="Print (white+black) beside the stipulation."
            checked={settings.pieceCount}
            onChange={(pieceCount) => onChange({ pieceCount })}
          />
        </>
      )}
    </div>
  );
}
