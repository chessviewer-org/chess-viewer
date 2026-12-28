import { ChevronDown } from '@/assets/icons';
import { type Label, t, tKnown } from '@/lib/language/translate';
import type { StudioPosition } from '@/modules/latex/project/projectModel';
import { TextField } from '@/ui/form/Fields';

import styles from './styles/diagram-editor.module.scss';

type ProblemField = 'twins' | 'condition' | 'dedication' | 'after' | 'version';

const FIELDS: readonly [ProblemField, Label, string][] = [
  ['twins', 'Twins', 'b) bKe8→e7  c) +wPd2'],
  ['condition', 'Fairy condition', 'Circe, Madrasi'],
  ['dedication', 'Dedication', 'Dedicated to John Rice'],
  ['after', 'After', 'after A. Kraemer'],
  ['version', 'Version', 'Version by the author']
];

interface Props {
  position: StudioPosition;
  open: boolean;
  patch: (change: Partial<StudioPosition>) => void;
}

export function ProblemSection({ position, open, patch }: Props) {
  return (
    <details
      open={open || FIELDS.some(([key]) => position[key] !== '')}
      className={styles.disclosure}
    >
      <summary className={styles.summary}>
        {t('Twins, conditions and dedication')}
        <ChevronDown className={styles.disclosureIcon} aria-hidden="true" />
      </summary>
      <div className={styles.notes}>
        {FIELDS.map(([key, label, placeholder]) => (
          <TextField
            key={key}
            label={t(label)}
            value={position[key]}
            onChange={(value) => patch({ [key]: value })}
            placeholder={tKnown(placeholder)}
          />
        ))}
      </div>
    </details>
  );
}
