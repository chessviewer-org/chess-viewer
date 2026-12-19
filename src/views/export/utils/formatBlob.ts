import {
  type ExportConfig,
  getRasterBlob
} from '@/modules/export/render/canvasExporter';
import { getSVGBlob } from '@/modules/export/render/svgExporter';
import type { ExportFormat } from '@/views/export/hooks/useExportWizard';

export function getFormatBlob(format: ExportFormat, config: ExportConfig) {
  return format === 'svg' ? getSVGBlob(config) : getRasterBlob(config, format);
}
