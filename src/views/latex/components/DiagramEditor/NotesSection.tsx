import { ChevronDown } from '@/assets/icons';
import { t } from '@/lib/language/translate';
import { LATEX_SOLUTION_LIMIT } from '@/modules/latex/latexHandoff';
import type { StudioPosition } from '@/modules/latex/project/projectModel';
import { TextField } from '@/ui/form/Fields';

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
        {t('Notes and solution')}
        <ChevronDown className={styles.disclosureIcon} aria-hidden="true" />
      </summary>
      <div className={styles.notes}>
        <div className={styles.noteFields}>
          {(!isDiagram || isGame) && (
            <TextField
              label={isGame ? t('Caption under the board') : t('Caption')}
              value={position.caption}
              onChange={(caption) => patch({ caption })}
              placeholder={
                isGame ? t('after 23...Qxd4') : t('Initial position')
              }
            />
          )}
          <TextField
            label={t('Remark')}
            value={position.remark}
            onChange={(remark) => patch({ remark })}
            placeholder={t('Correction, C+ (Popeye), notes')}
          />
        </div>
        <TextField
          label={t('Solution')}
          value={position.solution}
          onChange={(solution) => patch({ solution })}
          multiline
          rows={isDiagram ? 3 : 5}
          maxLength={LATEX_SOLUTION_LIMIT}
          placeholder="1.Qh5! Nf6 2.Qxf7#"
          hint={
            solutionsPrinted
              ? t('Printed in the Solutions section.')
              : t('Turn on Solutions under Document to print it.')
          }
        />
      </div>
    </details>
  );
}
