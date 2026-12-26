import {
  LATEX_COLUMN_RANGE,
  LATEX_DOCUMENT_CLASSES,
  LATEX_FONT_SIZES,
  type LATEX_PACKAGES,
  LATEX_PAPER_SIZES,
  type LatexBoardSize
} from 'problemist/latex';

import { type Label } from '@/lib/language/translate';

export const PACKAGE_COPY: Record<
  (typeof LATEX_PACKAGES)[number],
  { title: Label; summary: Label }
> = {
  diagram: {
    title: 'Problem diagram',
    summary: 'Author, source, award, stipulation and piece count.'
  },
  chessboard: {
    title: 'Annotated board',
    summary: 'Arrows, highlights, coordinates and side to move.'
  },
  skak: {
    title: 'Classic board',
    summary: 'Plain diagrams with coordinates.'
  }
};

export const MODE_OPTIONS = [
  {
    value: 'document',
    label: 'Document',
    hint: 'A complete file that compiles on its own.'
  },
  {
    value: 'snippet',
    label: 'Snippet',
    hint: 'Put the package and setup lines in the preamble, and the diagrams inside your document.'
  },
  {
    value: 'standalone',
    label: 'Figure',
    hint: 'A cropped PDF of just the diagrams, ready to include elsewhere.'
  }
] as const;

export const SIZE_OPTIONS: ReadonlyArray<{
  value: LatexBoardSize;
  label: Label;
}> = [
  { value: 'tiny', label: 'Tiny' },
  { value: 'small', label: 'Small' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' }
];

export const COLUMN_OPTIONS = Array.from(
  { length: LATEX_COLUMN_RANGE.max - LATEX_COLUMN_RANGE.min + 1 },
  (_, offset) => {
    const value = LATEX_COLUMN_RANGE.min + offset;
    return { value, label: String(value) };
  }
);

export const CLASS_OPTIONS = LATEX_DOCUMENT_CLASSES.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1)
}));

export const PAPER_OPTIONS = LATEX_PAPER_SIZES.map((value) => ({
  value,
  label: value === 'letter' ? 'Letter' : value.toUpperCase()
}));

export const FONT_OPTIONS = LATEX_FONT_SIZES.map((value) => ({
  value,
  label: `${value} pt`
}));
