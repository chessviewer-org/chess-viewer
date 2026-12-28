import { memo, useMemo } from 'react';

import { t, tLabels } from '@/lib/language/translate';
import type { StudioSettings } from '@/modules/latex/project/projectModel';
import { Section } from '@/ui/form/Section';
import { Segmented } from '@/ui/form/Segmented';
import {
  captionStyleLabels,
  effectiveCaptionStyle
} from '@/views/latex/utils/captionStyles';
import { estimateFit } from '@/views/latex/utils/layoutFit';

import { DocumentOptions } from './DocumentOptions';
import { FitNotice } from './FitNotice';
import { LayoutSwitches } from './LayoutSwitches';
import { COLUMN_OPTIONS, MODE_OPTIONS, SIZE_OPTIONS } from './options';
import { PackagePicker } from './PackagePicker';
import styles from './styles/settings-panel.module.scss';

interface SettingsPanelProps {
  fairyPosition?: boolean;
  settings: StudioSettings;
  onChange: (patch: Partial<StudioSettings>) => void;
}

export const SettingsPanel = memo(function SettingsPanel({
  settings,
  fairyPosition = false,
  onChange
}: SettingsPanelProps) {
  const fit = useMemo(() => estimateFit(settings), [settings]);
  return (
    <div className={styles.workspace}>
      <Section
        title={t('Layout')}
        description={t('How the boards look and sit on the page.')}
      >
        <PackagePicker
          value={settings.latexPackage}
          fairyPosition={fairyPosition}
          onChange={(latexPackage) => onChange({ latexPackage })}
        />

        <Segmented
          label={t('Caption style')}
          value={effectiveCaptionStyle(
            settings.latexPackage,
            settings.captionStyle
          )}
          options={captionStyleLabels(settings.latexPackage)}
          onChange={(captionStyle) => onChange({ captionStyle })}
        />

        <div className={styles.optionColumns}>
          <Segmented
            label={t('Board size')}
            value={settings.boardSize}
            options={tLabels(SIZE_OPTIONS)}
            onChange={(boardSize) => onChange({ boardSize })}
          />
          <Segmented
            label={t('Diagrams per row')}
            value={settings.columns}
            options={COLUMN_OPTIONS}
            onChange={(columns) => onChange({ columns })}
          />
        </div>
        <FitNotice
          fit={fit}
          mode={settings.mode}
          onUseColumns={(columns) => onChange({ columns })}
        />

        <LayoutSwitches settings={settings} onChange={onChange} />
      </Section>

      <Section
        title={t('Document')}
        description={t('What you download and the page around the diagrams.')}
      >
        <Segmented
          label={t('Output')}
          value={settings.mode}
          options={MODE_OPTIONS.map(({ value, label, hint }) => ({
            value,
            label: t(label),
            hint: t(hint)
          }))}
          onChange={(mode) => onChange({ mode })}
        />

        <DocumentOptions settings={settings} onChange={onChange} />
      </Section>
    </div>
  );
});
