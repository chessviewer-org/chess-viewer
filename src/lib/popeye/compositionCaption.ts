import {
  type CaptionLayout,
  compositionCaptionLayout as layoutCaption
} from 'problemist/popeye';

import { localStore } from '@/lib/platform/browserStorage';
import {
  calculateRenderSurfaceSize,
  getMaxCanvasArea,
  getMaxCanvasSize,
  type RenderSurfaceSize
} from '@/lib/platform/imageOptimizer';

export const PRINT_CAPTION_KEY = 'chess-print-caption';

function printCaptionEnabled(): boolean {
  return localStore.get(PRINT_CAPTION_KEY) !== 'false';
}

export function compositionCaptionLayout(
  source: string,
  boardWidth: number
): CaptionLayout {
  return layoutCaption(printCaptionEnabled() ? source : '', boardWidth);
}

export function calculatePositionSurfaceSize(
  boardSizeCm: number,
  showCoords: boolean,
  quality: number,
  showFrame: boolean,
  source: string
): RenderSurfaceSize & { caption: CaptionLayout; boardCanvasHeight: number } {
  const base = calculateRenderSurfaceSize(
    boardSizeCm,
    showCoords,
    quality,
    showFrame
  );
  const caption = compositionCaptionLayout(source, base.boardPixels);
  const height = base.canvasHeight + caption.height;
  const ratio = Math.min(
    1,
    getMaxCanvasSize() / Math.max(base.canvasWidth, height),
    Math.sqrt(getMaxCanvasArea() / (base.canvasWidth * height))
  );
  const canvasWidth = Math.round(base.canvasWidth * ratio);
  const canvasHeight = Math.round(height * ratio);
  const effectiveDPI = base.effectiveDPI * ratio;
  return {
    ...base,
    boardPixels: base.boardPixels * ratio,
    borderSize: base.borderSize * ratio,
    outline: base.outline * ratio,
    frameThickness: base.frameThickness * ratio,
    framePadding: base.framePadding * ratio,
    canvasWidth,
    canvasHeight,
    boardCanvasHeight: base.canvasHeight * ratio,
    physicalWidthCm: (canvasWidth / effectiveDPI) * 2.54,
    physicalHeightCm: (canvasHeight / effectiveDPI) * 2.54,
    effectiveDPI,
    scaleFactor: base.scaleFactor * ratio,
    caption: {
      ...caption,
      height: caption.height * ratio,
      fontSize: caption.fontSize * ratio,
      lineHeight: caption.lineHeight * ratio,
      padding: caption.padding * ratio
    }
  };
}
