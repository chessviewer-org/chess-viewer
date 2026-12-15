import { ChevronDown } from '@/assets/icons';
import type { StudioPosition } from '@/pages/LatexPage/utils/latexProject';
import { TextField } from '@/shared/ui/form/Fields';
import { LATEX_SOLUTION_LIMIT } from '@/shared/utils/latexHandoff';

import styles from './styles/diagram-editor.module.scss';

interface Props {
  position: StudioPosition;
  open: boolean;
  isDiagram: boolean;
  isGame: boolean;
  solutionsPrinted: boolean;
  patch: (change: Partial<StudioPosition>) => void;
}

export function NotesSection({
  position,
  open,
  isDiagram,
  isGame,
  solutionsPrinted,
  patch
}: Props) {
  return (
    <details
      open={open || Boolean(position.solution.trim())}
      className={styles.disclosure}
    >
      <summary className={styles.summary}>
        Notes and solution
        <ChevronDown className={styles.disclosureIcon} aria-hidden="true" />
      </summary>
      <div className={styles.notes}>
        <div className={styles.noteFields}>
          {(!isDiagram || isGame) && (
            <TextField
              label={isGame ? 'Caption under the board' : 'Caption'}
              value={position.caption}
              onChange={(caption) => patch({ caption })}
              placeholder={isGame ? 'after 23...Qxd4' : 'Initial position'}
            />
          )}
          <TextField
            label="Remark"
            value={position.remark}
            onChange={(remark) => patch({ remark })}
            placeholder="Correction, C+ (Popeye), notes"
          />
        </div>
        <TextField
          label="Solution"
          value={position.solution}
          onChange={(solution) => patch({ solution })}
          multiline
          rows={isDiagram ? 3 : 5}
          maxLength={LATEX_SOLUTION_LIMIT}
          placeholder="1.Qh5! Nf6 2.Qxf7#"
          hint={
            solutionsPrinted
              ? 'Printed in the Solutions section.'
              : 'Turn on Solutions under Document to print it.'
          }
        />
      </div>
    </details>
  );
}
