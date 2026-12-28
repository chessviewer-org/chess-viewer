import { YamlError } from './yamlValue';

const BLANK = new Set([' ', '\t']);

export class Cursor {
  index = 0;
  private lineStart = 0;
  private line: number;

  constructor(
    readonly text: string,
    firstLine: number
  ) {
    this.line = firstLine;
  }

  peek(): string {
    return this.text.charAt(this.index);
  }
  get column(): number {
    return this.index - this.lineStart;
  }
  get atEnd(): boolean {
    return this.index >= this.text.length;
  }
  get atLineEnd(): boolean {
    return this.atEnd || this.peek() === '\n';
  }

  fail(): never {
    throw new YamlError(this.line);
  }

  isBreakAt(index: number): boolean {
    const char = this.text.charAt(index);
    return char === '' || char === '\n' || BLANK.has(char);
  }

  newline() {
    this.index++;
    this.line++;
    this.lineStart = this.index;
  }

  skipBlanks() {
    while (BLANK.has(this.peek())) this.index++;
  }

  skipIndent() {
    while (this.peek() === ' ') this.index++;
  }

  endLine() {
    const start = this.index;
    this.skipBlanks();
    if (this.peek() === '#' && (this.index > start || this.column === 0))
      this.toLineEnd();
    if (!this.atLineEnd) this.fail();
  }

  toLineEnd(): string {
    const start = this.index;
    const end = this.text.indexOf('\n', start);
    this.index = end === -1 ? this.text.length : end;
    return this.text.slice(start, this.index);
  }

  skipToContent() {
    for (;;) {
      this.skipIndent();
      if (this.peek() === '\t') {
        this.skipBlanks();
        if (!this.atLineEnd && this.peek() !== '#') this.fail();
      }
      if (this.peek() === '#') this.toLineEnd();
      if (this.atEnd || this.peek() !== '\n') return;
      this.newline();
    }
  }

  foldBreaks(): string {
    let breaks = 0;
    this.skipBlanks();
    while (this.peek() === '\n') {
      this.newline();
      this.skipBlanks();
      breaks++;
    }
    return breaks === 1 ? ' ' : '\n'.repeat(breaks - 1);
  }
}
