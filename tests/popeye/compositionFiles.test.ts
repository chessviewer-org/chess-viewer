import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { popeyeProblems } from '@/lib/popeye/translation';
import { useCompositionFile } from '@/views/fairy/hooks/useCompositionFile';
import { useProblemCollection } from '@/views/fairy/hooks/useProblemCollection';

import { actAsync, actSync, renderHook } from '@tests/support/dom';
import { restoreStubs } from '@tests/support/globals';
import {
  captureDownloads,
  POPEYE,
  START,
  textsOf
} from '@tests/support/pageFixtures';

describe('problem collection', () => {
  const PLAIN = 'BeginProblem\nPieces White Ke1\nPieces Black Ke8\nEndProblem';
  const BAD = 'garbage';
  const BAD_REASON = 'Invalid FEN: expected 8 ranks, got 1';

  const mount = () => {
    const positions: string[] = [];
    const notes: Array<[string, string]> = [];
    const h = renderHook(() =>
      useProblemCollection(
        (position) => positions.push(position),
        (message, type) => notes.push([message, type])
      )
    );
    return { h, positions, notes };
  };

  test('opens at the first showable problem and describes every problem', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('set.inp', [BAD, PLAIN, POPEYE]));
    assert.deepEqual(h.current.collection, {
      name: 'set.inp',
      index: 1,
      problems: [
        { source: BAD, label: '1. Cannot be shown', error: BAD_REASON },
        { source: PLAIN, label: '2.', error: null },
        { source: POPEYE, label: '3. Loyd Puzzle #2', error: null }
      ]
    });
    assert.deepEqual(positions, [PLAIN]);
    assert.deepEqual(notes, []);
    h.unmount();
  });

  test('opens at the first problem and explains when none can be shown', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('bad.inp', [BAD, 'also bad']));
    assert.equal(h.current.collection?.index, 0);
    assert.deepEqual(positions, []);
    assert.deepEqual(notes, [
      [`Problem 1 cannot be shown: ${BAD_REASON}`, 'error']
    ]);
    h.unmount();
  });

  test('select moves between problems and reports the ones that fail', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.open('set.inp', [BAD, PLAIN, POPEYE]));
    notes.length = 0;
    actSync(() => h.current.select(2));
    assert.equal(h.current.collection?.index, 2);
    actSync(() => h.current.select(0));
    assert.equal(h.current.collection?.index, 0);
    assert.deepEqual(positions, [PLAIN, POPEYE]);
    assert.deepEqual(notes, [
      [`Problem 1 cannot be shown: ${BAD_REASON}`, 'error']
    ]);
    h.unmount();
  });

  test('select ignores indexes outside the collection', () => {
    const { h, positions } = mount();
    actSync(() => h.current.open('set.inp', [PLAIN, POPEYE]));
    const before = h.current.collection;
    for (const index of [-1, 2, 99, 1.5, Number.NaN]) {
      actSync(() => h.current.select(index));
    }
    assert.equal(h.current.collection, before);
    assert.deepEqual(positions, [PLAIN]);
    h.unmount();
  });

  test('select does nothing before a collection is opened or after it is closed', () => {
    const { h, positions, notes } = mount();
    actSync(() => h.current.select(0));
    assert.equal(h.current.collection, null);
    actSync(() => h.current.open('set.inp', [PLAIN, POPEYE]));
    actSync(() => h.current.close());
    assert.equal(h.current.collection, null);
    actSync(() => h.current.select(1));
    assert.equal(h.current.collection, null);
    assert.deepEqual(positions, [PLAIN]);
    assert.deepEqual(notes, []);
    h.unmount();
  });
});

describe('composition file', () => {
  afterEach(restoreStubs);

  const file = (name: string, size: number, text: () => Promise<string>) =>
    ({ name, size, text }) as File;

  const mount = (fen = START) => {
    const calls: unknown[][] = [];
    const h = renderHook(
      (p: { fen: string }) =>
        useCompositionFile({
          fen: p.fen,
          onPosition: (position) => calls.push(['position', position]),
          onCollection: (name, problems) =>
            calls.push(['collection', name, problems]),
          notify: (message, type) => calls.push(['notify', message, type])
        }),
      { fen }
    );
    return { h, calls };
  };

  test('rejects a file over one megabyte without reading it', async () => {
    const { h, calls } = mount();
    let reads = 0;
    await actAsync(() =>
      h.current.importFile(
        file('big.inp', 1024 * 1024 + 1, async () => (reads++, START))
      )
    );
    assert.deepEqual(calls, [
      ['notify', 'Choose a Popeye or FEN file up to 1 MB.', 'error']
    ]);
    assert.equal(reads, 0);
    h.unmount();
  });

  test('opens a fen file at exactly one megabyte', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(
        file('edge.fen', 1024 * 1024, async () => `\n${START}  \n`)
      )
    );
    assert.deepEqual(calls, [['position', START]]);
    h.unmount();
  });

  test('opens a single popeye problem as one position', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(file('one.inp', 10, async () => POPEYE))
    );
    assert.deepEqual(calls, [['position', POPEYE]]);
    h.unmount();
  });

  test('hands several problems to the collection instead of opening one', async () => {
    const { h, calls } = mount();
    const text = `${POPEYE}\n${POPEYE}\n`;
    await actAsync(() =>
      h.current.importFile(file('many.inp', 10, async () => text))
    );
    const problems = popeyeProblems(text);
    assert.equal(problems.length, 2);
    assert.deepEqual(calls, [['collection', 'many.inp', problems]]);
    h.unmount();
  });

  test('explains why a file is not usable', async () => {
    const { h, calls } = mount();
    await actAsync(() =>
      h.current.importFile(file('bad.txt', 10, async () => 'garbage'))
    );
    await actAsync(() =>
      h.current.importFile(file('empty.txt', 0, async () => '   '))
    );
    assert.deepEqual(calls, [
      ['notify', 'Invalid FEN: expected 8 ranks, got 1', 'error'],
      ['notify', 'FEN is empty.', 'error']
    ]);
    h.unmount();
  });

  test('saveFile refuses an invalid position', () => {
    const files = captureDownloads();
    const { h, calls } = mount('garbage');
    actSync(() => h.current.saveFile());
    assert.deepEqual(calls, [
      ['notify', 'Invalid FEN: expected 8 ranks, got 1', 'error']
    ]);
    assert.deepEqual(files, []);
    h.unmount();
  });

  test('saveFile writes the current position as a popeye input file', async () => {
    const files = captureDownloads();
    const { h, calls } = mount();
    actSync(() => h.current.saveFile());
    assert.deepEqual(
      files.map((f) => f.name),
      ['fairy-problem.inp']
    );
    assert.deepEqual(await textsOf(files), [
      'BeginProblem\nRemark ChessViewerFEN w KQkq - 0 1\nPieces Black Ra8 Sb8 Bc8 Qd8 Ke8 Bf8 Sg8 Rh8 Pa7 Pb7 Pc7 Pd7 Pe7 Pf7 Pg7 Ph7\nPieces White Pa2 Pb2 Pc2 Pd2 Pe2 Pf2 Pg2 Ph2 Ra1 Sb1 Bc1 Qd1 Ke1 Bf1 Sg1 Rh1\nEndProblem'
    ]);
    assert.equal(files[0]?.blob.type, 'text/plain;charset=utf-8');
    assert.deepEqual(calls, []);
    h.unmount();
  });

  test('saveFile follows the latest fen after a rerender', async () => {
    const files = captureDownloads();
    const { h } = mount('garbage');
    h.rerender({ fen: POPEYE });
    actSync(() => h.current.saveFile());
    assert.equal(files.length, 1);
    assert.deepEqual(await textsOf(files), [
      'BeginProblem\nauthor Loyd\ntitle Puzzle\nstipulation #2\nPieces Black Ke8\nPieces White Ke1\nEndProblem'
    ]);
    h.unmount();
  });
});
