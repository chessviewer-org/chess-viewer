import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { DEFAULT_ANALYSIS_SETTINGS } from 'problemist/popeye';

import { createPopeyeAdapter } from '@/modules/analysis/session/popeye';

import { restoreStubs, stubGlobal } from '@tests/support/globals';

afterEach(restoreStubs);

describe('Popeye input', () => {
  test('receives total invisible pieces after the others', () => {
    const inputs: string[] = [];
    class FakeWorker {
      onmessage: ((event: { data: unknown }) => void) | null = null;
      onerror = null;
      postMessage(data: { input?: string }) {
        if (data.input) inputs.push(data.input);
      }
      terminate() {}
      ready() {
        this.onmessage?.({ data: { type: 'ready' } });
      }
    }
    const workers: FakeWorker[] = [];
    stubGlobal(
      'Worker',
      class extends FakeWorker {
        constructor() {
          super();
          workers.push(this);
        }
      }
    );
    const adapter = createPopeyeAdapter(() => {});
    adapter.start({
      fen: 'BeginProblem\nremark TotalInvisible 2\nPieces White Kc1 Qd4 Black Ka1\ntwin Move a1 a2\nEndProblem',
      stipulation: '#2',
      settings: DEFAULT_ANALYSIS_SETTINGS,
      previousMove: undefined
    });
    workers[0]!.ready();
    adapter.destroy();
    assert.equal(inputs.length, 1);
    assert.match(
      inputs[0]!,
      /\nPieces White Qd4 Kc1\nPieces Black Ka1\nPieces TotalInvisible 2\ntwin Move a1 a2\nEndProblem$/
    );
    assert.doesNotMatch(inputs[0]!, /remark|condition/i);
  });
});
