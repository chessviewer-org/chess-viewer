import { memo, useMemo } from 'react';

import {
  captionStyleOptions,
  effectiveCaptionStyle
} from '@/pages/LatexPage/utils/captionStyles';
import type { StudioSettings } from '@/pages/LatexPage/utils/latexProject';
import { estimateFit } from '@/pages/LatexPage/utils/layoutFit';
import { Section } from '@/shared/ui/form/Section';
import { Segmented } from '@/shared/ui/form/Segmented';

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
        title="Layout"
        description="How the boards look and sit on the page."
      >
        <PackagePicker
          value={settings.latexPackage}
          fairyPosition={fairyPosition}
          onChange={(latexPackage) => onChange({ latexPackage })}
        />

        <Segmented
          label="Caption style"
          value={effectiveCaptionStyle(
            settings.latexPackage,
            settings.captionStyle
          )}
          options={captionStyleOptions(settings.latexPackage)}
          onChange={(captionStyle) => onChange({ captionStyle })}
        />

        <div className={styles.optionColumns}>
          <Segmented
            label="Board size"
            value={settings.boardSize}
            options={SIZE_OPTIONS}
            onChange={(boardSize) => onChange({ boardSize })}
          />
          <Segmented
            label="Diagrams per row"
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
        title="Document"
        description="What you download and the page around the diagrams."
      >
        <Segmented
          label="Output"
          value={settings.mode}
          options={MODE_OPTIONS}
          onChange={(mode) => onChange({ mode })}
        />

        <DocumentOptions settings={settings} onChange={onChange} />
      </Section>
    </div>
  );
});
