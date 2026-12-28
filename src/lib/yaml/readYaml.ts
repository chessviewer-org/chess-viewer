import { Cursor } from './cursor';
import { readBlockScalar, readQuoted } from './scalars';
import {
  plainValue,
  YamlError,
  type YamlMap,
  type YamlValue
} from './yamlValue';

const MAX_DEPTH = 32;
const MAX_TAG = 32;
const TEXT_TAGS = new Set(['!!str', '!!python/str', '!!python/unicode']);
const FLOW_END = new Set([',', '[', ']', '{', '}']);
const RESERVED = new Set([
  ...FLOW_END,
  '#',
  '&',
  '*',
  '!',
  '|',
  '>',
  "'",
  '"',
  '%',
  '@',
  '`'
]);

class Reader {
  private readonly cursor: Cursor;
  private readonly anchors = new Map<string, YamlValue>();

  constructor(text: string, firstLine: number) {
    this.cursor = new Cursor(text, firstLine);
  }

  read(): YamlValue {
    const { cursor } = this;
    cursor.skipToContent();
    const value = this.readBlock(-1, 0);
    cursor.skipToContent();
    if (!cursor.atEnd) cursor.fail();
    return value;
  }

  private isDash(): boolean {
    const { cursor } = this;
    return cursor.peek() === '-' && cursor.isBreakAt(cursor.index + 1);
  }

  private startsPlain(): boolean {
    const { cursor } = this;
    if (RESERVED.has(cursor.peek())) return false;
    return (
      !['-', '?', ':'].includes(cursor.peek()) ||
      !cursor.isBreakAt(cursor.index + 1)
    );
  }

  private readName(): string {
    const { cursor } = this;
    const start = ++cursor.index;
    while (!cursor.isBreakAt(cursor.index) && !FLOW_END.has(cursor.peek()))
      cursor.index++;
    if (cursor.index === start) cursor.fail();
    return cursor.text.slice(start, cursor.index);
  }

  private readAlias(): YamlValue {
    const value = this.anchors.get(this.readName());
    return value === undefined ? this.cursor.fail() : value;
  }

  private readBlock(parentIndent: number, depth: number): YamlValue {
    const { cursor } = this;
    if (depth > MAX_DEPTH) cursor.fail();
    const { column } = cursor;
    if (this.isDash()) return this.readSequence(column, depth);
    if (cursor.peek() === '"' || cursor.peek() === "'") {
      const text = readQuoted(cursor);
      if (!this.takeColon()) return this.endInline(text);
      return this.readMapping(column, text, depth);
    }
    const key = this.readPlainKey();
    return key === null
      ? this.readNode(parentIndent, depth)
      : this.readMapping(column, key, depth);
  }

  private takeColon(): boolean {
    const { cursor } = this;
    const start = cursor.index;
    cursor.skipBlanks();
    if (cursor.peek() === ':' && cursor.isBreakAt(cursor.index + 1)) {
      cursor.index++;
      return true;
    }
    cursor.index = start;
    return false;
  }

  private plainEnd(from: number, inFlow: boolean): number {
    const { cursor } = this;
    for (let index = from; ; index++) {
      const char = cursor.text.charAt(index);
      if (char === '' || char === '\n') return index;
      if (inFlow && FLOW_END.has(char)) return index;
      if (
        char === ':' &&
        (cursor.isBreakAt(index + 1) ||
          (inFlow && FLOW_END.has(cursor.text.charAt(index + 1))))
      )
        return index;
      if (char === '#' && index > from && cursor.isBreakAt(index - 1))
        return index;
    }
  }

  private readPlainKey(): string | null {
    const { cursor } = this;
    if (!this.startsPlain()) return null;
    const end = this.plainEnd(cursor.index, false);
    if (cursor.text.charAt(end) !== ':') return null;
    const key = cursor.text.slice(cursor.index, end).trimEnd();
    cursor.index = end + 1;
    return key;
  }

  private readKey(): string {
    const { cursor } = this;
    if (cursor.peek() === '"' || cursor.peek() === "'") {
      const key = readQuoted(cursor);
      return this.takeColon() ? key : cursor.fail();
    }
    return this.readPlainKey() ?? cursor.fail();
  }

  private readMapping(
    column: number,
    firstKey: string,
    depth: number
  ): YamlMap {
    const { cursor } = this;
    const map: YamlMap = new Map();
    let key = firstKey;
    for (;;) {
      map.set(key, this.readValue(column, true, depth + 1));
      cursor.skipToContent();
      if (cursor.atEnd || cursor.column < column) return map;
      if (cursor.column > column || this.isDash()) cursor.fail();
      key = this.readKey();
    }
  }

  private readSequence(column: number, depth: number): YamlValue[] {
    const { cursor } = this;
    const items: YamlValue[] = [];
    while (!cursor.atEnd && cursor.column === column && this.isDash()) {
      cursor.index++;
      items.push(this.readValue(column, false, depth + 1));
      cursor.skipToContent();
    }
    if (!cursor.atEnd && cursor.column > column) cursor.fail();
    return items;
  }

  private readValue(
    parentIndent: number,
    inMapping: boolean,
    depth: number
  ): YamlValue {
    const { cursor } = this;
    if (depth > MAX_DEPTH) cursor.fail();
    cursor.skipBlanks();
    if (cursor.peek() === '&')
      return this.readAnchored(parentIndent, inMapping, depth);
    if (cursor.peek() === '!') {
      this.readTextTag();
      return this.asText(this.readValue(parentIndent, inMapping, depth));
    }
    if (cursor.atLineEnd || cursor.peek() === '#') {
      cursor.skipToContent();
      const nested =
        cursor.column > parentIndent ||
        (inMapping && cursor.column === parentIndent && this.isDash());
      return !cursor.atEnd && nested
        ? this.readBlock(parentIndent, depth)
        : null;
    }
    return inMapping
      ? this.readNode(parentIndent, depth)
      : this.readBlock(parentIndent, depth);
  }

  private readAnchored(
    parentIndent: number,
    inMapping: boolean,
    depth: number
  ): YamlValue {
    const name = this.readName();
    const value = this.readValue(parentIndent, inMapping, depth);
    this.anchors.set(name, value);
    return value;
  }

  private readTextTag() {
    const { cursor } = this;
    const tag =
      /^[^\s,[\]{}]*/.exec(
        cursor.text.slice(cursor.index, cursor.index + MAX_TAG)
      )?.[0] ?? '';
    if (!TEXT_TAGS.has(tag)) cursor.fail();
    cursor.index += tag.length;
    cursor.skipBlanks();
  }

  private asText(value: YamlValue): string {
    if (value === null) return '';
    return typeof value === 'object' ? this.cursor.fail() : String(value);
  }

  private endInline<T extends YamlValue>(value: T): T {
    this.cursor.endLine();
    return value;
  }

  private readNode(parentIndent: number, depth: number): YamlValue {
    const { cursor } = this;
    switch (cursor.peek()) {
      case '|':
      case '>':
        return readBlockScalar(cursor, parentIndent);
      case '"':
      case "'":
        return this.endInline(readQuoted(cursor));
      case '[':
      case '{':
        return this.endInline(this.readFlow(depth));
      case '*':
        return this.endInline(this.readAlias());
      default:
        return this.readPlain(parentIndent);
    }
  }

  private takePlainLine(inFlow: boolean): string {
    const { cursor } = this;
    const end = this.plainEnd(cursor.index, inFlow);
    const text = cursor.text.slice(cursor.index, end).trimEnd();
    cursor.index = end;
    return text;
  }

  private readPlain(parentIndent: number): YamlValue {
    const { cursor } = this;
    if (!this.startsPlain()) cursor.fail();
    const parts = [this.takePlainLine(false)];
    while (cursor.peek() === '\n') {
      const { index } = cursor;
      const lineIndent = this.nextLineIndent(index);
      if (lineIndent <= parentIndent) break;
      parts.push(cursor.foldBreaks());
      if (cursor.peek() === '#') break;
      parts.push(this.takePlainLine(false));
    }
    if (cursor.peek() === ':') cursor.fail();
    return plainValue(parts.join('').trimEnd());
  }

  private nextLineIndent(from: number): number {
    const { text } = this.cursor;
    let index = from;
    let start = from;
    for (; index < text.length; index++) {
      const char = text.charAt(index);
      if (char === '\n') start = index + 1;
      else if (char !== ' ') return index - start;
    }
    return -1;
  }

  private readFlow(depth: number): YamlValue {
    if (depth > MAX_DEPTH) this.cursor.fail();
    return this.cursor.peek() === '['
      ? this.readFlowSequence(depth)
      : this.readFlowMapping(depth);
  }

  private flowSeparator(close: string): boolean {
    const { cursor } = this;
    this.skipFlow();
    const char = cursor.peek();
    if (char !== ',' && char !== close) cursor.fail();
    cursor.index++;
    return char === close;
  }

  private skipFlow() {
    const { cursor } = this;
    for (;;) {
      cursor.skipBlanks();
      if (cursor.peek() === '#') cursor.toLineEnd();
      if (cursor.peek() !== '\n') return;
      cursor.newline();
    }
  }

  private readFlowSequence(depth: number): YamlValue[] {
    const { cursor } = this;
    const items: YamlValue[] = [];
    cursor.index++;
    for (;;) {
      this.skipFlow();
      if (cursor.peek() === ']') {
        cursor.index++;
        return items;
      }
      items.push(this.readFlowNode(depth));
      if (this.flowSeparator(']')) return items;
    }
  }

  private readFlowMapping(depth: number): YamlMap {
    const { cursor } = this;
    const map: YamlMap = new Map();
    cursor.index++;
    for (;;) {
      this.skipFlow();
      if (cursor.peek() === '}') {
        cursor.index++;
        return map;
      }
      const key = this.readFlowNode(depth);
      if (key instanceof Map || Array.isArray(key)) return cursor.fail();
      this.skipFlow();
      let value: YamlValue = null;
      if (cursor.peek() === ':') {
        cursor.index++;
        this.skipFlow();
        if (cursor.peek() !== ',' && cursor.peek() !== '}')
          value = this.readFlowNode(depth);
      }
      map.set(String(key), value);
      if (this.flowSeparator('}')) return map;
    }
  }

  private readFlowNode(depth: number): YamlValue {
    const { cursor } = this;
    if (depth > MAX_DEPTH) cursor.fail();
    switch (cursor.peek()) {
      case '[':
      case '{':
        return this.readFlow(depth + 1);
      case '"':
      case "'":
        return readQuoted(cursor);
      case '*':
        return this.readAlias();
      case '&':
        return this.readFlowAnchored(depth);
      case '!':
        this.readTextTag();
        return this.asText(this.readFlowNode(depth + 1));
      default:
        return this.readFlowPlain();
    }
  }

  private readFlowAnchored(depth: number): YamlValue {
    const name = this.readName();
    this.skipFlow();
    const value = this.readFlowNode(depth + 1);
    this.anchors.set(name, value);
    return value;
  }

  private readFlowPlain(): YamlValue {
    const { cursor } = this;
    if (cursor.atEnd || !this.startsPlain()) cursor.fail();
    const parts = [this.takePlainLine(true)];
    while (cursor.peek() === '\n') {
      parts.push(cursor.foldBreaks());
      if (cursor.peek() === '#') break;
      parts.push(this.takePlainLine(true));
    }
    return plainValue(parts.join('').trimEnd());
  }
}

interface DocumentText {
  text: string;
  line: number;
}

function splitDocuments(source: string): DocumentText[] {
  const documents: DocumentText[] = [];
  let lines: string[] = [];
  let first = 1;
  const flush = (next: number, end = '\n') => {
    if (lines.some((line) => !/^\s*(?:#|$)/.test(line)))
      documents.push({ text: lines.join('\n') + end, line: first });
    lines = [];
    first = next;
  };
  for (const [index, line] of source.split('\n').entries()) {
    if (/^\.\.\.(?=\s|$)/.test(line)) flush(index + 2);
    else if (/^---(?=\s|$)/.test(line)) {
      if (lines.every((text) => /^%|^\s*(?:#|$)/.test(text))) lines = [];
      flush(index + 1);
      lines.push(line.replace('---', '   '));
    } else lines.push(line);
  }
  flush(0, '');
  return documents;
}

type YamlDocument = { text: string } & (
  | { value: YamlValue; error: null }
  | { value: null; error: YamlError }
);

export function readYamlDocuments(source: string): YamlDocument[] {
  const lines = source.replace(/^\uFEFF/, '').replaceAll(/\r\n?/g, '\n');
  return splitDocuments(lines).map(({ text, line }) => {
    try {
      return { text, value: new Reader(text, line).read(), error: null };
    } catch (error) {
      if (!(error instanceof YamlError)) throw error;
      return { text, value: null, error };
    }
  });
}
