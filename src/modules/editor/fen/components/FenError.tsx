import { AlertCircle } from '@/assets/icons';
import styles from '@/modules/editor/fen/styles/fen-toolbar.module.scss';

interface FenErrorProps {
  message: string;
}

export function FenError({ message }: FenErrorProps) {
  return (
    <div
      className={`${styles.errorContainer} ${
        message ? styles.errorContainerVisible : styles.errorContainerHidden
      }`}
    >
      <div className={styles.errorContent}>
        <div id="fen-error" className={styles.errorMessage} role="alert">
          <AlertCircle className={styles.errorIcon} aria-hidden="true" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
