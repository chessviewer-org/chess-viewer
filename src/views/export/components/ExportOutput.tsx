import { Download, type LucideIcon } from '@/assets/icons';
import { Archive, FileImage, Folder } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import controls from '@/modules/export/styles/export-controls.module.scss';
import { classNames } from '@/ui/classNames';
import styles from '@/views/export/styles/export-settings-step.module.scss';

interface OutputRowProps {
  icon: LucideIcon;
  name: string;
}

function OutputRow({ icon: Icon, name }: OutputRowProps) {
  return (
    <span className={styles.outputRow}>
      <Icon className={styles.outputIcon} aria-hidden="true" />
      <span className={styles.outputName} title={name}>
        {name}
      </span>
    </span>
  );
}

interface OutputSummaryProps {
  folderName: string | null;
  files: string[];
}

export function OutputSummary({ folderName, files }: OutputSummaryProps) {
  return (
    <div className={controls.group}>
      <h3 className={controls.eyebrow}>{t('Output')}</h3>
      <div className={styles.output}>
        {folderName !== null && (
          <OutputRow icon={Folder} name={`${folderName}/`} />
        )}
        <ul
          className={classNames(
            styles.outputList,
            folderName !== null && styles.outputListNested
          )}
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

interface DownloadActionsProps {
  label: string;
  zipName: string | null;
  onExport: (asZip: boolean) => void;
}

export function DownloadActions({
  label,
  zipName,
  onExport
}: DownloadActionsProps) {
  return (
    <div
      className={classNames(
        styles.downloads,
        zipName !== null && styles.downloadsSplit
      )}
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
