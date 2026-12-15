import { AlertCircle } from '@/assets/icons';
import styles from '@/components/features/Fen/styles/fen-toolbar.module.scss';

export function FenError({ message }: { message: string }) {
  return (
    <div
      className={`${styles['errorContainer']} ${
        message
          ? styles['errorContainerVisible']
          : styles['errorContainerHidden']
      }`}
    >
      <div className={styles['errorContent']}>
        <div id="fen-error" className={styles['errorMessage']} role="alert">
          <AlertCircle className={styles['errorIcon']} aria-hidden="true" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
