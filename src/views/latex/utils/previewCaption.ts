import { positionPieceCounts } from 'problemist/fairy';
import { parseFEN, positionContext } from 'problemist/fairy';
import { compositionCaption } from 'problemist/popeye';

import type { Label } from '@/lib/language/translate';
import { usableFen } from '@/modules/latex/project/fenCheck';
import {
  type StudioPosition,
  type StudioSettings
} from '@/modules/latex/project/projectModel';

type Line = [key: string, text: string];

interface CaptionLayout {
  above: Line[];
  left: string;
  right: string;
  center: string;
  after: string;
  emphasis: boolean;
}

export function captionContext(rawFen: string) {
  const fen = usableFen(rawFen);
  const toMove: Label =
    fen && positionContext(fen).fenMetadata.split(' ')[0] === 'b'
      ? 'Black to move'
      : 'White to move';
  return {
    valid: fen !== null,
    counts: fen ? positionPieceCounts(parseFEN(fen)) : null,
    toMove,
    composition: fen ? [...new Set(compositionCaption(fen))] : []
  };
}

function joined(parts: string[], separator: string): string {
  return parts.filter(Boolean).join(separator);
}

function filled(lines: Line[]): Line[] {
  return lines.filter(([, text]) => text);
}

function lineage(position: StudioPosition): Line[] {
  return filled([
    ['after', position.after],
    ['version', position.version]
  ]);
}

function dedication(position: StudioPosition): Line[] {
  return filled([['dedication', position.dedication]]);
}

function problemTerms(position: StudioPosition, ...extra: string[]): string {
  return joined([position.condition, position.twins, ...extra], '\n');
}

function diagramAuthors(author: string): Line[] {
  return author
    .split(';')
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name, index): Line => {
      const [surname = '', given = ''] = name
        .split(',')
        .map((part) => part.trim());
      return [`author-${index}`, joined([given, surname], ' ')];
    });
}

function diagramLayout(
  position: StudioPosition,
  style: StudioSettings['captionStyle'],
  heading: string,
  count: string
): CaptionLayout {
  const below = {
    left: position.stipulation,
    right: count,
    center: '',
    after: '',
    emphasis: false
  };
  if (style === 'game')
    return {
      above: [
        ['heading', heading],
        [
          'source',
          joined(
            [
              joined([position.white, position.black], ' – '),
              position.event,
              position.date
            ],
            ', '
          )
        ]
      ],
      left: joined([position.caption, position.remark], ' — '),
      right: count,
      center: '',
      after: '',
      emphasis: false
    };
  if (style === 'plain')
    return {
      ...below,
      above: [['heading', heading]],
      after: problemTerms(position)
    };
  return {
    ...below,
    above: [
      ['heading', heading],
      ...diagramAuthors(position.author),
      ...lineage(position),
      ['source', position.source],
      ['award', position.award],
      ...dedication(position)
    ],
    after: problemTerms(position, position.remark)
  };
}

export function captionLayout(
  position: StudioPosition,
  number: number,
  settings: StudioSettings,
  { counts, toMove }: ReturnType<typeof captionContext>
): CaptionLayout {
  const isDiagram = settings.latexPackage === 'diagram';
  const style = position.captionStyle ?? settings.captionStyle;
  const count =
    counts && (isDiagram || settings.pieceCount)
      ? `(${counts.white}+${counts.black}${counts.neutral ? `+${counts.neutral}` : ''})`
      : '';
  const numberText = settings.numbering
    ? isDiagram
      ? String(number)
      : `No. ${number}`
    : '';
  const heading = joined([numberText, position.caption], '  ');
  const credits: Line[] = [
    ['author', position.author],
    ...lineage(position),
    ['source', position.source],
    ['award', position.award],
    ...dedication(position),
    ['remark', position.remark]
  ];
  const terms = problemTerms(position);
  const blank = {
    above: [],
    left: '',
    right: '',
    center: '',
    after: '',
    emphasis: true
  };

  if (isDiagram) return diagramLayout(position, style, numberText, count);

  switch (style) {
    case 'problem':
      return {
        ...blank,
        above: [['heading', heading], ...credits],
        left: count,
        right: position.stipulation,
        after: terms
      };
    case 'study':
      return {
        ...blank,
        above: [['heading', heading], ...credits],
        center: joined([position.stipulation, count], '  '),
        after: terms
      };
    case 'game':
      return {
        above: [
          ['heading', numberText],
          ['players', joined([position.white, position.black], ' – ')],
          ['event', joined([position.event, position.date], ', ')],
          ['remark', position.remark]
        ],
        left: position.caption,
        right: toMove,
        center: '',
        after: '',
        emphasis: true
      };
    case 'plain':
      return {
        ...blank,
        above: [['heading', numberText]],
        center: position.stipulation,
        after: terms
      };
    default:
      return {
        ...blank,
        center: joined(
          [
            heading,
            position.author,
            position.after,
            position.version,
            position.source,
            position.award,
            position.dedication,
            position.remark,
            joined([position.stipulation, count], '  '),
            terms
          ],
          '\n'
        )
      };
  }
}
