import {
  createDefaultProject,
  createPosition
} from '@/views/latex/utils/latexProject';

import { stubGlobal, stubProperty } from './globals';
import { browserWindow } from './pagesEnv';

export const SIZE_ERROR = 'Board size must be between 4cm and 8cm.';

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function projectOf(count: number, selected = 0) {
  const base = createDefaultProject();
  const positions = Array.from({ length: count }, (_, i) =>
    createPosition(`fen-${i}`, { caption: `c${i}`, author: 'A' })
  );
  return { ...base, positions, selectedId: positions[selected]!.id };
}

export const ids = (project: { positions: { id: string }[] }) =>
  project.positions.map((p) => p.id);

export const captions = (project: { positions: { caption: string }[] }) =>
  project.positions.map((p) => p.caption);

export const OTHER = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

export const THIRD = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

export class FakeElement extends EventTarget {
  constructor(
    readonly tagName = 'DIV',
    readonly isContentEditable = false,
    private readonly ancestors: readonly string[] = []
  ) {
    super();
  }

  closest(selector: string) {
    return this.ancestors.includes(selector) ? this : null;
  }
}

export function installElements() {
  stubGlobal('Element', FakeElement);
  stubGlobal('HTMLElement', FakeElement);
}

export function press(key: string, target?: EventTarget) {
  const event = new Event('keydown', { cancelable: true });
  Object.defineProperty(event, 'key', { value: key });
  if (target) Object.defineProperty(event, 'target', { value: target });
  browserWindow.dispatchEvent(event);
  return event;
}

export const POPEYE = [
  'BeginProblem',
  'Author Loyd',
  'Title Puzzle',
  'Stipulation #2',
  'Pieces White Ke1',
  'Pieces Black Ke8',
  'EndProblem'
].join('\n');

export function captureDownloads() {
  const files: Array<{ name: string; blob: Blob }> = [];
  let pending: Blob | null = null;
  stubProperty(URL, 'createObjectURL', (blob: Blob) => {
    pending = blob;
    return 'blob:test';
  });
  stubProperty(URL, 'revokeObjectURL', () => {});
  const link = {
    href: '',
    download: '',
    rel: '',
    click() {
      if (pending === null) throw new Error('no blob was created');
      files.push({ name: link.download, blob: pending });
    }
  };
  stubGlobal('document', {
    createElement: () => link,
    body: {
      appendChild: () => {},
      removeChild: () => {},
      contains: () => false
    }
  });
  return files;
}

export const textsOf = (files: Array<{ blob: Blob }>) =>
  Promise.all(files.map((f) => f.blob.text()));
