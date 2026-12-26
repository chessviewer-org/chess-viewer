import type { LatexPosition } from 'problemist/latex';

import { t } from '@/lib/language/translate';
import { generatePositionLatex as generateLatexDocument } from '@/modules/latex/fairyLatex';
import { fenProblem, usableFen } from '@/modules/latex/project/fenCheck';
import { textField } from '@/modules/latex/project/positions';
import type {
  BuildResult,
  LatexProject,
  SkippedPosition,
  StudioPosition
} from '@/modules/latex/project/projectModel';

import { positionAnnotations } from './boardPreview';

function toLatexPosition(position: StudioPosition, fen: string): LatexPosition {
  const { highlights, arrows } = positionAnnotations(position);
  return {
    fen,
    flipped: position.flipped,
    ...textField('caption', position.caption),
    ...textField('author', position.author),
    ...textField('source', position.source),
    ...textField('award', position.award),
    ...textField('stipulation', position.stipulation),
    ...textField('remark', position.remark),
    ...textField('dedication', position.dedication),
    ...textField('after', position.after),
    ...textField('version', position.version),
    ...textField('condition', position.condition),
    ...textField('twins', position.twins),
    ...textField('solution', position.solution),
    ...textField('white', position.white),
    ...textField('black', position.black),
    ...textField('event', position.event),
    ...textField('date', position.date),
    ...(position.captionStyle ? { captionStyle: position.captionStyle } : {}),
    highlights,
    arrows
  };
}

export function buildLatex<
  T extends Pick<LatexProject, 'positions' | 'settings'>
>(project: T): BuildResult {
  const skipped: SkippedPosition[] = [];
  const positions: LatexPosition[] = [];

  project.positions.forEach((position, index) => {
    const fen = usableFen(position.fen);
    if (fen === null) {
      skipped.push({
        id: position.id,
        index,
        reason: fenProblem(position.fen) ?? t('Invalid FEN')
      });
      return;
    }
    positions.push(toLatexPosition(position, fen));
  });

  if (positions.length === 0) {
    return { code: '', skipped, error: t('Add at least one valid position.') };
  }

  const { settings } = project;
  try {
    const code = generateLatexDocument({
      positions,
      latexPackage: settings.latexPackage,
      mode: settings.mode,
      boardSize: settings.boardSize,
      showCoords: settings.showCoords,
      showMover: settings.showMover,
      columns: settings.columns,
      documentClass: settings.documentClass,
      paper: settings.paper,
      fontSize: settings.fontSize,
      marginMm: settings.marginMm,
      title: settings.title,
      documentAuthor: settings.documentAuthor,
      numbering: settings.numbering,
      pieceCount: settings.pieceCount,
      solutions: settings.solutions,
      captionStyle: settings.captionStyle
    });
    return {
      code,
      skipped,
      error: null
    };
  } catch (err: unknown) {
    return {
      code: '',
      skipped,
      error: err instanceof Error ? err.message : t('Could not build LaTeX')
    };
  }
}
