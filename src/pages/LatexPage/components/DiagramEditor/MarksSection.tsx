import { ChevronDown } from '@/assets/icons';
import { MarkField } from '@/pages/LatexPage/components/controls/MarkField';
import type {
  PositionWarnings,
  StudioPosition
} from '@/pages/LatexPage/utils/latexProject';

import styles from './styles/diagram-editor.module.scss';

interface Props {
  position: StudioPosition;
  open: boolean;
  supported: boolean;
  warnings: PositionWarnings;
  patch: (change: Partial<StudioPosition>) => void;
}

const listWarning = (label: string, invalid: string[]) =>
  invalid.length ? `Ignored ${label}: ${invalid.join(', ')}` : null;

export function MarksSection({
  position,
  open,
  supported,
  warnings,
  patch
}: Props) {
  return (
    <details open={open} className={styles.disclosure}>
      <summary className={styles.summary}>
        Highlights and arrows
        <ChevronDown className={styles.disclosureIcon} aria-hidden="true" />
      </summary>
      {supported ? (
        <div className={styles.marks}>
          <MarkField
            label="Highlighted squares"
            value={position.squares}
            color={position.squareColor}
            placeholder="e4 d5"
            error={listWarning('squares', warnings.squares)}
            onChange={(squares) => patch({ squares })}
            onColorChange={(squareColor) => patch({ squareColor })}
          />
          <MarkField
            label="Circled squares"
            value={position.rings}
            color={position.ringColor}
            placeholder="f7"
            error={listWarning('squares', warnings.rings)}
            onChange={(rings) => patch({ rings })}
            onColorChange={(ringColor) => patch({ ringColor })}
          />
          <MarkField
            label="Arrows"
            value={position.arrows}
            color={position.arrowColor}
            placeholder="e2-e4 g1-f3"
            error={listWarning('arrows', warnings.arrows)}
            onChange={(arrows) => patch({ arrows })}
            onColorChange={(arrowColor) => patch({ arrowColor })}
          />
        </div>
      ) : (
        <p className={styles.hint}>
          Available with the Annotated board style under Document.
        </p>
      )}
    </details>
  );
}
