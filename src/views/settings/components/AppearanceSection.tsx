import { memo } from 'react';

import { Contrast, Monitor, Moon, Palette, Sun } from '@/assets/icons';
import { type ContrastPreference } from '@/lib/preferences/a11yUtils';
import { type ThemeModePreference } from '@/lib/preferences/themeMode';
import {
  useDragSensitivitySetting,
  useReducedMotionSetting
} from '@/modules/appearance/hooks/useMotionPreferences';
import { useThemeMode } from '@/modules/appearance/hooks/useTheme';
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
  label: string;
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
  label: string;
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
        title="Appearance & Accessibility"
        description="Saved on this device and synced when you sign in."
      />
      <SettingsPanel>
        <SettingsRow
          title="Theme"
          description="Light, dark or your system's setting. Dark is recommended."
          control={
            <CustomSelect
              value={themeMode}
              onChange={setThemeMode}
              options={THEME_MODE_OPTIONS}
              ariaLabel="Theme"
            />
          }
        />
        <SettingsRow
          title="Contrast"
          description="Stronger borders and text for better readability, on top of your theme."
          control={
            <CustomSelect
              value={contrast}
              onChange={setContrast}
              options={CONTRAST_OPTIONS}
              ariaLabel="Contrast"
            />
          }
        />
        <SettingsRow
          title="Color vision"
          description="Preview the interface with a common color vision deficiency. Exported diagrams are not affected."
          control={
            <CustomSelect
              value={colorVision}
              onChange={setColorVision}
              options={COLOR_VISION_OPTIONS}
              ariaLabel="Color vision"
            />
          }
        />
        <SettingsRow
          title="Reduced motion"
          description="Replace animations with instant changes. Follows your system unless you override it here."
          control={
            <CustomSelect
              value={reducedMotion}
              onChange={setReducedMotion}
              options={REDUCED_MOTION_OPTIONS}
              ariaLabel="Reduced motion"
            />
          }
        />
        <SettingsRow
          title="Drag sensitivity"
          description="How far a piece moves before it counts as a drag. Choose Low if accidental touches move pieces on your phone."
          control={
            <CustomSelect
              value={dragSensitivity}
              onChange={setDragSensitivity}
              options={DRAG_SENSITIVITY_OPTIONS}
              ariaLabel="Drag sensitivity"
            />
          }
        />
      </SettingsPanel>
    </div>
  );
});

AppearanceSection.displayName = 'AppearanceSection';
