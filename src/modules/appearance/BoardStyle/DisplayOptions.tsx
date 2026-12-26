import { memo } from 'react';

import { t } from '@/lib/language/translate';
import { Checkbox } from '@/ui/Checkbox';

import styles from './styles/display-options.module.scss';

interface DisplayOptionsProps {
  showCoords: boolean;
  setShowCoords: (show: boolean) => void;
  showThinFrame: boolean;
  setShowThinFrame: (show: boolean) => void;

  showMarks?: boolean;
  setShowMarks?: (show: boolean) => void;

  hideLabel?: boolean;

  applyToAll?: boolean;
  setApplyToAll?: (apply: boolean) => void;
}

function DisplayOptionsComponent({
  showCoords,
  setShowCoords,
  showThinFrame,
  setShowThinFrame,
  showMarks,
  setShowMarks,
  hideLabel = false,
  applyToAll,
  setApplyToAll
}: DisplayOptionsProps) {
  return (
    <div className={styles.options}>
      {!hideLabel && (
        <span className={styles.label}>{t('Display Options')}</span>
      )}

      <Checkbox
        checked={showCoords}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setShowCoords(e.target.checked)
        }
        label={t('Show Coordinates')}
      />

      <Checkbox
        checked={showThinFrame}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setShowThinFrame(e.target.checked)
        }
        label={t('Board Frame')}
      />

      {showMarks !== undefined && setShowMarks !== undefined && (
        <Checkbox
          checked={showMarks}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setShowMarks(e.target.checked)
          }
          label={t('Arrows and Highlights')}
        />
      )}

      {applyToAll !== undefined && setApplyToAll !== undefined && (
        <Checkbox
          checked={applyToAll}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setApplyToAll(e.target.checked)
          }
          label={t('Apply to All Positions')}
        />
      )}
    </div>
  );
}

export const DisplayOptions = memo(DisplayOptionsComponent);
DisplayOptions.displayName = 'DisplayOptions';
