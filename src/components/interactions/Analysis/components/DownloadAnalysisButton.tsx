import { Download } from '@/assets/icons';
import styles from '@/components/interactions/Analysis/styles/analysis.module.scss';
import { saveBlob } from '@/shared/utils/saveBlob';

interface Props {
  label: string;
  extension: 'pgn' | 'txt';
  type: string;
  disabled: boolean;
  content: () => string;
}

export function DownloadAnalysisButton({
  label,
  extension,
  type,
  disabled,
  content
}: Props) {
  return (
    <button
      type="button"
      className={styles.iconButton}
      disabled={disabled}
      aria-label={label}
      title={label}
      onClick={() =>
        saveBlob(
          new Blob([content()], { type: `${type};charset=utf-8` }),
          'chessviewer-analysis',
          extension
        )
      }
    >
      <Download className={styles.controlIcon} aria-hidden="true" />
    </button>
  );
}
