import { memo, useMemo } from 'react';

import { Check, Copy, Download } from '@/assets/icons';
import { Section } from '@/ui/form/Section';
import type {
  BuildResult,
  StudioSettings
} from '@/views/latex/utils/latexProject';
import { latexRequirements } from '@/views/latex/utils/latexRequirements';

const BYTES_PER_KB = 1024;

import { CommandLine } from './CommandLine';
import styles from './styles/export-card.module.scss';

interface ExportCardProps {
  build: BuildResult;
  total: number;
  settings: StudioSettings;
  fileName: string;
  downloadName: string;
  onFileNameChange: (value: string) => void;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
}

export const ExportCard = memo(function ExportCard({
  build,
  total,
  settings,
  fileName,
  downloadName,
  onFileNameChange,
  copied,
  onCopy,
  onDownload
}: ExportCardProps) {
  const requirements = useMemo(
    () => latexRequirements(settings, build.code),
    [settings, build.code]
  );
  const stats = useMemo(() => {
    if (!build.code) return null;
    return {
      diagrams: total - build.skipped.length,
      lines: build.code.split('\n').length,
      kb: Math.max(1, Math.round(new Blob([build.code]).size / BYTES_PER_KB))
    };
  }, [build, total]);

  return (
    <div className={styles.exportCard}>
      <Section
        title="Export"
        description="Download the source or copy it into your editor."
      >
        {stats && (
          <dl className={styles.stats}>
            {[
              ['Diagrams', stats.diagrams],
              ['Lines', stats.lines],
              ['KB', stats.kb]
            ].map(([label, value]) => (
              <div key={label} className={styles.stat}>
                <dt className={styles.label}>{label}</dt>
                <dd className={styles.statValue}>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {build.error && (
          <p role="alert" className={styles.error}>
            {build.error}
          </p>
        )}

        {build.skipped.length > 0 && (
          <div role="status" className={styles.skipped}>
            <p className={styles.skippedTitle}>
              {build.skipped.length} diagram
              {build.skipped.length === 1 ? ' is' : 's are'} left out
            </p>
            <ul className={styles.skippedList}>
              {build.skipped.map((item) => (
                <li key={item.id} className={styles.skippedItem}>
                  No. {item.index + 1}: {item.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        <label className={styles.fileName}>
          <span className={styles.label}>File name</span>
          <span className={styles.fileNameField}>
            <input
              type="text"
              value={fileName}
              maxLength={80}
              autoComplete="off"
              spellCheck="false"
              onChange={(event) => onFileNameChange(event.target.value)}
              className={styles.fileNameInput}
            />
            <span className={styles.fileExtension}>.tex</span>
          </span>
        </label>

        <div className={styles.exportActions}>
          <button
            type="button"
            onClick={onDownload}
            disabled={!build.code}
            className={styles.downloadButton}
          >
            <Download className={styles.icon} aria-hidden="true" />
            Download
          </button>
          <button
            type="button"
            onClick={onCopy}
            disabled={!build.code}
            className={styles.copyButton}
          >
            {copied ? (
              <Check className={styles.copiedIcon} aria-hidden="true" />
            ) : (
              <Copy className={styles.icon} aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </Section>

      <Section title="Compile" description="Turn the source into a PDF.">
        <p className={styles.instructionsText}>
          {settings.mode === 'snippet'
            ? 'Put package and setup lines before \\begin{document}, and the diagrams inside your document. Compile the enclosing document with pdfLaTeX. Needs '
            : 'Compile with pdfLaTeX. Needs '}
          <span className={styles.packageNames}>
            {requirements.packages.join(', ')}
          </span>{' '}
          from TeX Live or MiKTeX.
        </p>
        <CommandLine label="Install" command={requirements.install} />
        {settings.mode !== 'snippet' && (
          <CommandLine
            label="Compile"
            command={requirements.compile(downloadName)}
          />
        )}
      </Section>
    </div>
  );
});
