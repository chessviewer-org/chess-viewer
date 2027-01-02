import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { boardView, problemView } from '@/modules/embed/embedView';

import '@tests/support/domEnvironment';

const BOARD = {
  fen: '4k3/8/8/8/8/8/3P4/4K3 w - - 0 1',
  flipped: false,
  light: '#eeeed2',
  dark: '#769656',
  pieces: 'merida',
  shapes: new Map<string, string>()
};

const attributes = (element: Element, names: readonly string[]) =>
  names.map((name) => element.getAttribute(name));
const pieces = (link: HTMLElement) =>
  [...link.querySelectorAll('image')].map((image) =>
    attributes(image, ['href', 'x', 'y', 'width', 'height'])
  );

describe('the embedded board', () => {
  test('puts every piece on its own square', () => {
    assert.deepEqual(pieces(boardView(BOARD)), [
      ['/piece/merida/bK.svg', '4', '0', '1', '1'],
      ['/piece/merida/wP.svg', '3', '6', '1', '1'],
      ['/piece/merida/wK.svg', '4', '7', '1', '1']
    ]);
  });

  test('turns the pieces and their description for Black', () => {
    const link = boardView({ ...BOARD, flipped: true });
    assert.deepEqual(pieces(link), [
      ['/piece/merida/bK.svg', '3', '7', '1', '1'],
      ['/piece/merida/wP.svg', '4', '1', '1', '1'],
      ['/piece/merida/wK.svg', '3', '0', '1', '1']
    ]);
    assert.equal(
      link.querySelector('svg')!.getAttribute('aria-label'),
      'White: white king e1, white pawn d2. Black: black king e8'
    );
  });

  test('paints 32 dark squares over the light board', () => {
    const svg = boardView(BOARD).querySelector('svg')!;
    assert.deepEqual(attributes(svg, ['viewBox', 'role', 'aria-label']), [
      '0 0 8 8',
      'img',
      'White: white pawn d2, white king e1. Black: black king e8'
    ]);
    assert.deepEqual(
      attributes(svg.querySelector('rect')!, ['width', 'height', 'fill']),
      ['8', '8', '#eeeed2']
    );
    const dark = svg.querySelector('path')!;
    assert.equal(dark.getAttribute('fill'), '#769656');
    const squares = [
      ...dark.getAttribute('d')!.matchAll(/M(\d),(\d)h1v1h-1z/g)
    ].map(([, col, row]) => [Number(col), Number(row)] as const);
    assert.equal(new Set(squares.map(String)).size, 32);
    assert.equal(
      squares.every(([col, row]) => (col + row) % 2 === 1),
      true
    );
  });

  test('opens the same position in the editor in a new tab', () => {
    const link = boardView(BOARD);
    assert.equal(
      link.getAttribute('href'),
      '/#position=4k3%2F8%2F8%2F8%2F8%2F8%2F3P4%2F4K3%20w%20-%20-%200%201'
    );
    assert.deepEqual(
      [link.target, link.rel, link.title],
      ['_blank', 'noopener noreferrer', 'Open in ChessViewer']
    );
  });
});

describe('the embedded fairy board', () => {
  const PROBLEM =
    'BeginProblem\nRemark ChessViewerSymbols f5=wT\nPieces Neutral Gb8 CYa1\nPieces White Kc8\nEndProblem';
  const sources = (shapes: Map<string, string>) =>
    pieces(boardView({ ...BOARD, fen: PROBLEM, shapes })).map(
      ([href = '', x, y]) => [String(href).slice(0, 26), x, y]
    );

  test('draws turned, neutral and letter pieces and symbols', () => {
    assert.deepEqual(sources(new Map([['CY', 'B270']])), [
      ['/fairypiece/merida/nQ180.s', '1', '0'],
      ['/piece/merida/wK.svg', '2', '0'],
      ['data:image/svg+xml;charset', '5', '3'],
      ['/fairypiece/merida/nB270.s', '0', '7']
    ]);
  });

  test('picks a free shape when the address names none', () => {
    const [letter] = sources(new Map()).slice(-1);
    assert.match(String(letter?.[0]), /^\/fairypiece\/merida\/n/);
  });

  test('opens the whole problem in Fairy Chess Studio', () => {
    const link = boardView({ ...BOARD, fen: PROBLEM });
    assert.equal(
      link.getAttribute('href'),
      `/fairy-chess#position=${encodeURIComponent(PROBLEM)}`
    );
  });
});

test('a problem is announced as plain text', () => {
  const message = problemView('<img src=x onerror=alert(1)>');
  assert.equal(message.getAttribute('role'), 'alert');
  assert.equal(
    message.textContent,
    'This board cannot be shown. <img src=x onerror=alert(1)>'
  );
  assert.equal(message.children.length, 0);
});
