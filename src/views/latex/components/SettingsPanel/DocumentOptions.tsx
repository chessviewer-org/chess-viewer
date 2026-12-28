import { LATEX_MARGIN_RANGE_MM } from 'problemist/latex';

import { t } from '@/lib/language/translate';
import type { StudioSettings } from '@/modules/latex/project/projectModel';
import { TextField } from '@/ui/form/Fields';
import { Segmented } from '@/ui/form/Segmented';
import { RangeField } from '@/views/latex/components/controls/RangeField';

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
              label={t('Title')}
              value={settings.title}
              onChange={(title) => onChange({ title })}
              maxLength={200}
              hint={t('Adds a title page when filled in.')}
            />
            <TextField
              label={t('Document author')}
              value={settings.documentAuthor}
              onChange={(documentAuthor) => onChange({ documentAuthor })}
              maxLength={200}
            />
          </div>
          <div className={styles.optionColumns}>
            <Segmented
              label={t('Paper')}
              value={settings.paper}
              options={PAPER_OPTIONS}
              onChange={(paper) => onChange({ paper })}
            />
            <Segmented
              label={t('Font size')}
              value={settings.fontSize}
              options={FONT_OPTIONS}
              onChange={(fontSize) => onChange({ fontSize })}
            />
          </div>
          <div className={styles.optionColumns}>
            <Segmented
              label={t('Document class')}
              value={settings.documentClass}
              options={CLASS_OPTIONS}
              onChange={(documentClass) => onChange({ documentClass })}
            />
            <RangeField
              label={t('Margin')}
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
          {t(
            'Title, paper, font size and margins apply to the Document output.'
          )}
        </p>
      )}
    </>
  );
}
