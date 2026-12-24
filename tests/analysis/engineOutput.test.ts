import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from 'problemist';

import { EMPTY_ANALYSIS } from '@/lib/engines/stockfish/analysisState';
import { watchDownload } from '@/lib/engines/stockfish/downloadProgress';
import { buildSearchInput } from '@/lib/engines/stockfish/input';
import {
  parseInfo,
  scoreText,
  type SearchInfo,
  searchLine
} from '@/lib/engines/stockfish/output';
import {
  applyUnread,
  newSearch,
  recordInfo
} from '@/lib/engines/stockfish/search';
import { DEFAULT_ANALYSIS_SETTINGS } from '@/lib/engines/stockfish/settings';

import { nextTask } from '@tests/support/globals';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 7';

const info = (extra: Partial<SearchInfo> = {}): SearchInfo => ({
  multipv: 1,
  depth: 10,
  cp: 20,
  pv: ['e2e4'],
  ...extra
});
const search = (fen = STARTING_FEN) =>
  newSearch(buildSearchInput(fen), DEFAULT_ANALYSIS_SETTINGS);

describe('Stockfish output', () => {
  test('nothing is known before the first search', () => {
    assert.deepEqual(EMPTY_ANALYSIS, {
      status: 'idle',
      lines: [],
      score: '',
      depth: 0,
      nodes: 0,
      download: 0,
      message: '',
      elapsedMs: 0
    });
  });

  test('a line needs a depth, a score and moves', () => {
    const full = 'info depth 12 multipv 2 score cp -31 nodes 900 pv e2e4 e7e5';
    assert.deepEqual(parseInfo(full), {
      multipv: 2,
      depth: 12,
      nodes: 900,
      cp: -31,
      pv: ['e2e4', 'e7e5']
    });
    assert.deepEqual(parseInfo('info depth 3 score mate -2 pv a7a8q'), {
      multipv: 1,
      depth: 3,
      mate: -2,
      pv: ['a7a8q']
    });
    for (const missing of ['depth 12 ', 'score cp -31 ', ' pv e2e4 e7e5'])
      assert.equal(parseInfo(full.replace(missing, '')), null, missing);
  });

  test('scores are signed for White, with one decimal', () => {
    const scores: Array<[Partial<SearchInfo>, 'w' | 'b', string]> = [
      [{ cp: 0 }, 'w', '0.0'],
      [{ cp: 100 }, 'w', '+1.0'],
      [{ cp: 1000 }, 'b', '-10.0'],
      [{ cp: 10 }, 'w', '+0.1'],
      [{ mate: 3 }, 'w', '#3'],
      [{ mate: 3 }, 'b', '#-3']
    ];
    for (const [score, turn, text] of scores)
      assert.equal(scoreText(info(score), turn), text);
  });

  test('a line shows sixteen half moves, numbered from its position', () => {
    const shuffle = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
    const { position } = buildSearchInput(STARTING_FEN);
    const line = searchLine(
      position,
      1,
      info({ pv: Array.from({ length: 5 }, () => shuffle).flat() })
    );
    assert.equal(line.moves.length, 16);
    assert.match(line.key, /^1\. Nf3 Nf6 2\. Ng1 Ng8 3\. Nf3 /);
    const black = buildSearchInput(AFTER_E4).position;
    const reply = searchLine(black, 7, info({ pv: ['e7e5', 'g1f3', 'b8c6'] }));
    assert.equal(reply.key, '7... e5 8. Nf3 Nc6');
  });
});

describe('Stockfish search state', () => {
  test('numbers moves from the position and one when it has no number', () => {
    assert.equal(search(AFTER_E4).fullmove, 7);
    const input = buildSearchInput(STARTING_FEN);
    const unnumbered = { ...input, fen: 'x w - - 0 0' };
    assert.equal(newSearch(unnumbered, DEFAULT_ANALYSIS_SETTINGS).fullmove, 1);
  });

  test('keeps the newest line of each rank and the score of the first', () => {
    const current = search();
    recordInfo(current, info({ cp: 5, nodes: 100 }));
    recordInfo(
      current,
      info({ multipv: 2, cp: -40, depth: 9, pv: ['d2d4'], nodes: 200 })
    );
    recordInfo(current, info({ cp: 30, depth: 11, pv: ['c2c4'] }));
    assert.deepEqual([...current.unread.keys()], [2, 1]);
    const state = applyUnread(EMPTY_ANALYSIS, current);
    assert.deepEqual(
      state.lines.map(({ id, key, score }) => [id, key, score]),
      [
        [1, '1. c4', '+0.3'],
        [2, '1. d4', '-0.4']
      ]
    );
    assert.deepEqual(
      [state.score, state.depth, state.nodes],
      ['+0.3', 11, 200]
    );
    assert.equal(current.unread.size, 0);
    assert.equal(applyUnread(state, current), state);
    recordInfo(current, info({ multipv: 2, cp: 90, pv: ['d2d4'] }));
    assert.equal(applyUnread(state, current).score, '+0.3');
  });
});

describe('engine download', () => {
  test('progress is asked for and kept between nothing and all', async () => {
    const sent: unknown[] = [];
    const worker = {
      postMessage: (message: unknown) => sent.push(message)
    } as Pick<Worker, 'postMessage'> as Worker;
    const seen: number[] = [];
    const port = watchDownload(worker, (percent) => seen.push(percent));
    assert.equal(sent[0], 'setoption name CanOutputEngineDownloadProgress');
    const { progressPort } = sent[1] as { progressPort: MessagePort };
    for (const percent of [-1, 0.5, 1, 1.5, '1', undefined])
      progressPort.postMessage({ percent });
    progressPort.postMessage(null);
    for (let turn = 0; turn < 20 && seen.length < 4; turn++) await nextTask();
    port.close();
    assert.deepEqual(seen, [0, 0.5, 1, 1]);
  });
});
