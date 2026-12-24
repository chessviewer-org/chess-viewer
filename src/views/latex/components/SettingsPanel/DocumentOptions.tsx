import { LATEX_MARGIN_RANGE_MM } from 'problemist/latex';

import { TextField } from '@/ui/form/Fields';
import { Segmented } from '@/ui/form/Segmented';
import { RangeField } from '@/views/latex/components/controls/RangeField';
import type { StudioSettings } from '@/views/latex/utils/latexProject';

import { CLASS_OPTIONS, FONT_OPTIONS, PAPER_OPTIONS } from './options';
import styles from './styles/settings-panel.module.scss';

interface Props {
  settings: StudioSettings;
  onChange: (patch: Partial<StudioSettings>) => void;
}

export function DocumentOptions({ settings, onChange }: Props) {
  return (
    <>
      {settings.mode === 'document' ? (
        <div className={styles.documentOptions}>
          <div className={styles.documentCredits}>
            <TextField
              label="Title"
              value={settings.title}
              onChange={(title) => onChange({ title })}
              maxLength={200}
              hint="Adds a title page when filled in."
            />
            <TextField
              label="Document author"
              value={settings.documentAuthor}
              onChange={(documentAuthor) => onChange({ documentAuthor })}
              maxLength={200}
            />
          </div>
          <div className={styles.optionColumns}>
            <Segmented
              label="Paper"
              value={settings.paper}
              options={PAPER_OPTIONS}
              onChange={(paper) => onChange({ paper })}
            />
            <Segmented
              label="Font size"
              value={settings.fontSize}
              options={FONT_OPTIONS}
              onChange={(fontSize) => onChange({ fontSize })}
            />
          </div>
          <div className={styles.optionColumns}>
            <Segmented
              label="Document class"
              value={settings.documentClass}
              options={CLASS_OPTIONS}
              onChange={(documentClass) => onChange({ documentClass })}
            />
            <RangeField
              label="Margin"
              value={settings.marginMm}
              min={LATEX_MARGIN_RANGE_MM.min}
              max={LATEX_MARGIN_RANGE_MM.max}
              unit="mm"
              onChange={(marginMm) => onChange({ marginMm })}
            />
          </div>
        </div>
      ) : (
        <p className={styles.documentHint}>
          Title, paper, font size and margins apply to the Document output.
        </p>
      )}
    </>
  );
}
