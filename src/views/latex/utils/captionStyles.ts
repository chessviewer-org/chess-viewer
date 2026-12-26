import { type LatexCaptionStyle, type LatexPackage } from 'problemist/latex';

import { type Label, t } from '@/lib/language/translate';

interface CaptionStyleOption {
  value: LatexCaptionStyle;
  label: Label;
  hint: Label;
}

const BOARD_OPTIONS: ReadonlyArray<CaptionStyleOption> = [
  {
    value: 'problem',
    label: 'Problem',
    hint: 'Number and credits above; (white+black) bottom-left, stipulation bottom-right.'
  },
  {
    value: 'study',
    label: 'Study',
    hint: 'Number and credits above; stipulation and piece count centred below.'
  },
  {
    value: 'game',
    label: 'Game',
    hint: 'Players, event and date above; caption and side to move below.'
  },
  {
    value: 'plain',
    label: 'Plain',
    hint: 'Only the number above and the stipulation below.'
  },
  {
    value: 'classic',
    label: 'Classic',
    hint: 'Everything stacked under the board.'
  }
];

const DIAGRAM_OPTIONS: ReadonlyArray<CaptionStyleOption> = [
  {
    value: 'problem',
    label: 'Problem',
    hint: 'Number, authors, source and award above; stipulation bottom-left, (white+black) bottom-right, remark below.'
  },
  {
    value: 'game',
    label: 'Game',
    hint: 'Players, event and date above; caption bottom-left, piece count bottom-right.'
  },
  {
    value: 'plain',
    label: 'Plain',
    hint: 'Number above; stipulation and piece count below.'
  }
];

export function captionStyleOptions(
  latexPackage: LatexPackage
): ReadonlyArray<CaptionStyleOption> {
  return latexPackage === 'diagram' ? DIAGRAM_OPTIONS : BOARD_OPTIONS;
}

export function captionStyleLabels(latexPackage: LatexPackage) {
  return captionStyleOptions(latexPackage).map(({ value, label, hint }) => ({
    value,
    label: t(label),
    hint: t(hint)
  }));
}

export function effectiveCaptionStyle(
  latexPackage: LatexPackage,
  style: LatexCaptionStyle
): LatexCaptionStyle {
  return captionStyleOptions(latexPackage).some(
    (option) => option.value === style
  )
    ? style
    : 'problem';
}
