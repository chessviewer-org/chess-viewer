import { t, tKnown } from '@/lib/language/translate';
interface ExportJob<T> {
  label: string;
  run: () => Promise<T>;
}

interface ExportFailure {
  label: string;
  reason: string;
}

interface ExportOutcome<T> {
  results: T[];
  done: string[];
  failed: ExportFailure[];
}

interface ExportSummary {
  type: 'warning' | 'error';
  message: string;
}

export function isExportCancelled(error: unknown): boolean {
  return error instanceof Error && error.message === 'Export cancelled';
}

export class ExplainedError extends Error {}

export function exportFailureReason(error: unknown): string {
  let current: unknown = error;
  while (
    current instanceof Error &&
    !(current instanceof ExplainedError) &&
    current.cause instanceof Error
  )
    current = current.cause;
  return current instanceof Error ? current.message : String(current);
}

export async function runExportJobs<T>(
  jobs: readonly ExportJob<T>[]
): Promise<ExportOutcome<T>> {
  const outcome: ExportOutcome<T> = { results: [], done: [], failed: [] };
  for (const job of jobs) {
    try {
      outcome.results.push(await job.run());
      outcome.done.push(job.label);
    } catch (error) {
      if (isExportCancelled(error)) throw error;
      outcome.failed.push({
        label: job.label,
        reason: exportFailureReason(error)
      });
    }
  }
  return outcome;
}

function groupByReason(failed: readonly ExportFailure[]) {
  const groups = new Map<string, string[]>();
  for (const { label, reason } of failed)
    groups.set(reason, [...(groups.get(reason) ?? []), label]);
  return groups;
}

export function summariseExport(
  { done, failed }: Pick<ExportOutcome<unknown>, 'done' | 'failed'>,
  archive?: string
): ExportSummary | null {
  if (failed.length === 0) return null;
  const groups = groupByReason(failed);
  const [first = ''] = groups.keys();
  const failures = [...groups]
    .map(([reason, labels]) =>
      t('{formats} failed: {reason}', {
        formats: labels.join(', '),
        reason: tKnown(reason)
      })
    )
    .join(' ');
  if (done.length === 0)
    return {
      type: 'error',
      message:
        groups.size === 1
          ? t('Export failed: {reason}', { reason: tKnown(first) })
          : failures
    };
  const names = done.join(', ');
  const saved = archive
    ? t('{positions} saved to {file}.', { positions: names, file: archive })
    : t('{formats} downloaded.', { formats: names });
  return {
    type: 'warning',
    message: `${saved} ${failures}`
  };
}

export const DEFAULT_EXPORT_FILE_NAME = 'chessboard';
export const DEFAULT_EXPORT_FOLDER_NAME = 'chessboard-export';
export const FORMAT_EXTENSIONS: Record<'jpeg' | 'png' | 'svg', string> = {
  jpeg: 'jpg',
  png: 'png',
  svg: 'svg'
};

export interface ExportPackaging {
  folder?: string;
  zip: boolean;
}
