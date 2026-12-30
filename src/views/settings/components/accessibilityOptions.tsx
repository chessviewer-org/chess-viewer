import type { ReactNode } from 'react';

import { MousePointer } from '@/assets/icons';
import {
  Eye,
  Layers,
  Monitor,
  Shield,
  Sparkles,
  Zap
} from '@/assets/icons/pageIcons';
import { type Label } from '@/lib/language/translate';
import type { ColorVisionPreference } from '@/lib/preferences/colorVision';
import type { DragSensitivity } from '@/lib/preferences/dragSensitivity';
import type { ReducedMotionPreference } from '@/lib/preferences/reducedMotion';
import styles from '@/views/settings/styles/select-option.module.scss';

export const COLOR_VISION_OPTIONS: Array<{
  value: ColorVisionPreference;
  label: Label;
  icon: ReactNode;
}> = [
  {
    value: 'none',
    label: 'None — standard colours',
    icon: <Eye className={styles.icon} />
  },
  {
    value: 'deuteranopia',
    label: 'Deuteranopia (green-blind)',
    icon: <Layers className={styles.icon} />
  },
  {
    value: 'protanopia',
    label: 'Protanopia (red-blind)',
    icon: <Layers className={styles.icon} />
  },
  {
    value: 'tritanopia',
    label: 'Tritanopia (blue-blind)',
    icon: <Layers className={styles.icon} />
  }
];

export const REDUCED_MOTION_OPTIONS: Array<{
  value: ReducedMotionPreference;
  label: Label;
  icon: ReactNode;
}> = [
  {
    value: 'system',
    label: 'Follow system setting',
    icon: <Monitor className={styles.icon} />
  },
  {
    value: 'reduce',
    label: 'Reduce motion',
    icon: <Zap className={styles.icon} />
  },
  {
    value: 'full',
    label: 'Always full motion',
    icon: <Sparkles className={styles.icon} />
  }
];

export const DRAG_SENSITIVITY_OPTIONS: Array<{
  value: DragSensitivity;
  label: Label;
  icon: ReactNode;
}> = [
  {
    value: 'low',
    label: 'Low — ignore stray touches',
    icon: <Shield className={styles.icon} />
  },
  {
    value: 'medium',
    label: 'Medium — balanced',
    icon: <MousePointer className={styles.icon} />
  },
  {
    value: 'high',
    label: 'High — pick up instantly',
    icon: <Zap className={styles.icon} />
  }
];
