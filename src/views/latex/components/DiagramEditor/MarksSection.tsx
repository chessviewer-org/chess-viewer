import { ChevronDown } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import type {
  PositionWarnings,
  StudioPosition
} from '@/modules/latex/project/projectModel';
import { MarkField } from '@/views/latex/components/controls/MarkField';

import styles from './styles/diagram-editor.module.scss';

interface Props {
  position: StudioPosition;
  open: boolean;
  supported: boolean;
  warnings: PositionWarnings;
  patch: (change: Partial<StudioPosition>) => void;
}

const listWarning = (invalid: string[]) =>
  invalid.length > 0
    ? t('Ignored: {values}', { values: invalid.join(', ') })
    : null;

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
        {t('Highlights and arrows')}
        <ChevronDown className={styles.disclosureIcon} aria-hidden="true" />
      </summary>
      {supported ? (
        <div className={styles.marks}>
          <MarkField
            label={t('Highlighted squares')}
            value={position.squares}
            color={position.squareColor}
            placeholder="e4 d5"
            error={listWarning(warnings.squares)}
            onChange={(squares) => patch({ squares })}
            onColorChange={(squareColor) => patch({ squareColor })}
          />
          <MarkField
            label={t('Circled squares')}
            value={position.rings}
            color={position.ringColor}
            placeholder="f7"
            error={listWarning(warnings.rings)}
            onChange={(rings) => patch({ rings })}
            onColorChange={(ringColor) => patch({ ringColor })}
          />
          <MarkField
            label={t('Arrows')}
            value={position.arrows}
            color={position.arrowColor}
            placeholder="e2-e4 g1-f3"
            error={listWarning(warnings.arrows)}
            onChange={(arrows) => patch({ arrows })}
            onColorChange={(arrowColor) => patch({ arrowColor })}
          />
        </div>
      ) : (
        <p className={styles.hint}>
          {t('Available with the Annotated board style under Document.')}
        </p>
      )}
    </details>
  );
}
