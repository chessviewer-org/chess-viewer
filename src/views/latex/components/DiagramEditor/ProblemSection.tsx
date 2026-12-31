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
  patch: (change: Partial<StudioPosition>) => void;
}

export function ProblemSection({ position, patch }: Props) {
  return (
    <div className={`${styles.fields} ${styles.problemFields}`}>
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
  );
}
