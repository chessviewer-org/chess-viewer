import {
  Archive,
  Download,
  FileImage,
  Folder,
  type LucideIcon
} from '@/assets/icons';
import { t } from '@/lib/language/translate';
import controls from '@/modules/export/styles/export-controls.module.scss';
import styles from '@/views/export/styles/export-settings-step.module.scss';

const OutputRow = ({
  icon: Icon,
  name
}: {
  icon: LucideIcon;
  name: string;
}) => (
  <span className={styles.outputRow}>
    <Icon className={styles.outputIcon} aria-hidden="true" />
    <span className={styles.outputName} title={name}>
      {name}
    </span>
  </span>
);

export function OutputSummary({
  folderName,
  files
}: {
  folderName: string | null;
  files: string[];
}) {
  return (
    <div className={controls.group}>
      <h3 className={controls.eyebrow}>{t('Output')}</h3>
      <div className={styles.output}>
        {folderName !== null && (
          <OutputRow icon={Folder} name={`${folderName}/`} />
        )}
        <ul
          className={`${styles.outputList} ${folderName !== null ? styles.outputListNested : ''}`}
        >
          {files.map((file) => (
            <li key={file}>
              <OutputRow icon={FileImage} name={file} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function DownloadActions({
  label,
  zipName,
  onExport
}: {
  label: string;
  zipName: string | null;
  onExport: (asZip: boolean) => void;
}) {
  return (
    <div
      className={`${styles.downloads} ${zipName !== null ? styles.downloadsSplit : ''}`}
    >
      <button
        type="button"
        onClick={() => onExport(false)}
        className={styles.download}
      >
        <Download
          className={styles.downloadIcon}
          strokeWidth={2.25}
          aria-hidden="true"
        />
        {label}
      </button>
      {zipName !== null && (
        <button
          type="button"
          onClick={() => onExport(true)}
          title={t('Download {name}', { name: zipName })}
          aria-label={t('Download as ZIP archive {name}', { name: zipName })}
          className={styles.downloadZip}
        >
          <Archive
            className={styles.downloadIcon}
            strokeWidth={2.25}
            aria-hidden="true"
          />
          {t('Download ZIP')}
        </button>
      )}
    </div>
  );
}
