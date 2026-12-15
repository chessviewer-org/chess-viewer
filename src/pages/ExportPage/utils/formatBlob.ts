import type { ExportFormat } from '@/pages/ExportPage/hooks/useExportWizard';
import {
  type ExportConfig,
  getRasterBlob
} from '@/shared/utils/canvasExporter';
import { getSVGBlob } from '@/shared/utils/svgExporter';

export function getFormatBlob(format: ExportFormat, config: ExportConfig) {
  return format === 'svg' ? getSVGBlob(config) : getRasterBlob(config, format);
}
