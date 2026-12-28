const NAME = 'ChessViewerMarks';
const LINE = new RegExp(
  `^[ \\t]*\\S+[ \\t]+${NAME}[ \\t]+(.*)(?:\\r?\\n|$)`,
  'im'
);
const COMMENT = new RegExp(`^${NAME}\\s+(.*)$`, 'i');

export const markRemark = (marks: string) => `${NAME} ${marks}`;

export const remarkMarks = (remark: string): string | null =>
  COMMENT.exec(remark)?.[1]?.trim() ?? null;

export function takeMarks(source: string): { source: string; marks: string } {
  const marks = LINE.exec(source)?.[1]?.trim() ?? '';
  return { source: marks ? source.replace(LINE, '') : source, marks };
}
