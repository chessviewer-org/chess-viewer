import { memo } from 'react';

import { Contrast, Monitor, Moon, Palette, Sun } from '@/assets/icons';
import { type Label, t, tLabels } from '@/lib/language/translate';
import { type ContrastPreference } from '@/lib/preferences/contrastPreference';
import { type ThemeModePreference } from '@/lib/preferences/themeMode';
import {
  useDragSensitivitySetting,
  useReducedMotionSetting
} from '@/modules/appearance/hooks/useMotionPreferences';
import { useThemeMode } from '@/modules/appearance/hooks/useThemeMode';
import {
  useColorVisionSetting,
  useContrastSetting
} from '@/modules/appearance/hooks/useVisualPreferences';
import { CustomSelect } from '@/ui/CustomSelect';
import styles from '@/views/settings/styles/appearance-section.module.scss';
import selectOption from '@/views/settings/styles/select-option.module.scss';

import {
  COLOR_VISION_OPTIONS,
  DRAG_SENSITIVITY_OPTIONS,
  REDUCED_MOTION_OPTIONS
} from './accessibilityOptions';
import { SettingsHeading, SettingsPanel, SettingsRow } from './SettingsParts';

const THEME_MODE_OPTIONS: Array<{
  value: ThemeModePreference;
  label: Label;
  icon: React.ReactNode;
}> = [
  {
    value: 'light',
    label: 'Light',
    icon: <Sun className={selectOption.icon} />
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: <Moon className={selectOption.icon} />
  },
  {
    value: 'system',
    label: 'System',
    icon: <Monitor className={selectOption.icon} />
  }
];

const CONTRAST_OPTIONS: Array<{
  value: ContrastPreference;
  label: Label;
  icon: React.ReactNode;
}> = [
  {
    value: 'normal',
    label: 'Default',
    icon: <Contrast className={selectOption.icon} />
  },
  {
    value: 'high',
    label: 'High contrast',
    icon: <Contrast className={selectOption.icon} />
  }
];

export const AppearanceSection = memo(function AppearanceSection() {
  const [themeMode, setThemeMode] = useThemeMode();
  const [contrast, setContrast] = useContrastSetting();
  const [colorVision, setColorVision] = useColorVisionSetting();
  const [reducedMotion, setReducedMotion] = useReducedMotionSetting();
  const [dragSensitivity, setDragSensitivity] = useDragSensitivitySetting();

  return (
    <div className={styles.root}>
      <SettingsHeading
        icon={Palette}
        title={t('Appearance & Accessibility')}
        description={t('Saved on this device and synced when you sign in.')}
      />
      <SettingsPanel>
        <SettingsRow
          title={t('Theme')}
          description={t(
            "Light, dark or your system's setting. Dark is recommended."
          )}
          control={
            <CustomSelect
              value={themeMode}
              onChange={setThemeMode}
              options={tLabels(THEME_MODE_OPTIONS)}
              ariaLabel={t('Theme')}
            />
          }
        />
        <SettingsRow
          title={t('Contrast')}
          description={t(
            'Stronger borders and text for better readability, on top of your theme.'
          )}
          control={
            <CustomSelect
              value={contrast}
              onChange={setContrast}
              options={tLabels(CONTRAST_OPTIONS)}
              ariaLabel={t('Contrast')}
            />
          }
        />
        <SettingsRow
          title={t('Color vision')}
          description={t(
            'Preview the interface with a common color vision deficiency. Exported diagrams are not affected.'
          )}
          control={
            <CustomSelect
              value={colorVision}
              onChange={setColorVision}
              options={tLabels(COLOR_VISION_OPTIONS)}
              ariaLabel={t('Color vision')}
            />
          }
        />
        <SettingsRow
          title={t('Reduced motion')}
          description={t(
            'Replace animations with instant changes. Follows your system unless you override it here.'
          )}
          control={
            <CustomSelect
              value={reducedMotion}
              onChange={setReducedMotion}
              options={tLabels(REDUCED_MOTION_OPTIONS)}
              ariaLabel={t('Reduced motion')}
            />
          }
        />
        <SettingsRow
          title={t('Drag sensitivity')}
          description={t(
            'How far a piece moves before it counts as a drag. Choose Low if accidental touches move pieces on your phone.'
          )}
          control={
            <CustomSelect
              value={dragSensitivity}
              onChange={setDragSensitivity}
              options={tLabels(DRAG_SENSITIVITY_OPTIONS)}
              ariaLabel={t('Drag sensitivity')}
            />
          }
        />
      </SettingsPanel>
    </div>
  );
});

AppearanceSection.displayName = 'AppearanceSection';
