import { useState } from 'react';

import { t } from '@/lib/language/translate';

import styles from './styles/diagram-editor.module.scss';

interface Props {
  canShare: boolean;
  onApplyToAll: () => void;
}

export function ApplyToAllButton({ canShare, onApplyToAll }: Props) {
  const [applied, setApplied] = useState(false);
  return (
    <button
      type="button"
      className={styles.applyButton}
      disabled={!canShare}
      title={canShare ? undefined : t('Add another diagram to share details')}
      onClick={() => {
        onApplyToAll();
        setApplied(true);
      }}
      onBlur={() => setApplied(false)}
    >
      {applied ? t('Copied to every diagram') : t('Use for all diagrams')}
    </button>
  );
}
