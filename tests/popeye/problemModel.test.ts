import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { parseFEN, positionContext, validateFEN } from '@/lib/chess/fenParser';
import {
  applyProblem,
  isProblemDirty,
  type ProblemFields,
  problemStatus,
  readProblem
} from '@/modules/fairy/problemModel';

import { applied, FEN_A } from '@tests/support/appDataFixtures';

describe('problem model', () => {
  const emptyMetadata = {
    author: '',
    title: '',
    origin: '',
    remark: '',
    twin: ''
  };
  const problem = (extra: Partial<ProblemFields> = {}): ProblemFields => ({
    stipulation: '',
    structured: false,
    conditions: '',
    options: '',
    metadata: emptyMetadata,
    ...extra
  });

  test('a missing command list reads as an empty problem', () => {
    assert.deepEqual(readProblem(null), problem());
    assert.deepEqual(readProblem('[]'), problem());
  });

  test('commands are grouped by keyword and joined by newlines', () => {
    const commands = [
      { keyword: 'stipulation', value: 'h#2' },
      { keyword: 'condition', value: 'Circe' },
      { keyword: 'condition', value: 'Madrasi' },
      { keyword: 'option', value: 'Defence 2' },
      { keyword: 'author', value: 'A. Composer' },
      { keyword: 'twin', value: 'a) Diagram' },
      { keyword: 'twin', value: 'b) Move' },
      { keyword: 'unrelated', value: 'ignored' }
    ];
    assert.deepEqual(readProblem(JSON.stringify(commands)), {
      stipulation: 'h#2',
      structured: false,
      conditions: 'Circe\nMadrasi',
      options: 'Defence 2',
      metadata: {
        ...emptyMetadata,
        author: 'A. Composer',
        twin: 'a) Diagram\nb) Move'
      }
    });
  });

  test('a structured stipulation is flagged as such', () => {
    const read = readProblem(
      JSON.stringify([{ keyword: 'sstipulation', value: 'h#2' }])
    );
    assert.equal(read.stipulation, 'h#2');
    assert.equal(read.structured, true);
  });

  test('dirtiness is detected for every field', () => {
    const base = problem();
    assert.equal(isProblemDirty(base, problem()), false);
    const changes: Partial<ProblemFields>[] = [
      { stipulation: 'h#2' },
      { structured: true },
      { conditions: 'Circe' },
      { options: 'Defence' },
      ...(['author', 'title', 'origin', 'remark', 'twin'] as const).map(
        (key) => ({ metadata: { ...emptyMetadata, [key]: 'x' } })
      )
    ];
    for (const change of changes)
      assert.equal(
        isProblemDirty(base, problem(change)),
        true,
        JSON.stringify(change)
      );
  });

  test('applying to an invalid position is refused', () => {
    assert.deepEqual(applyProblem('nonsense', problem()), {
      error: {
        field: 'position',
        message: 'Correct the position notation before applying this problem.'
      }
    });
  });

  test('unknown conditions and options name the offending token', () => {
    assert.deepEqual(
      applyProblem(FEN_A, problem({ conditions: 'Circe\nBogus' })),
      {
        error: {
          field: 'conditions',
          message:
            'Popeye does not recognise the condition “Bogus”, or the abbreviation is ambiguous.'
        }
      }
    );
    assert.deepEqual(applyProblem(FEN_A, problem({ options: 'Nonsense' })), {
      error: {
        field: 'options',
        message:
          'Popeye does not recognise the option “Nonsense”, or the abbreviation is ambiguous.'
      }
    });
  });

  test('a valid problem serialises and reads back unchanged', () => {
    const draft = problem({
      stipulation: ' h#2 ',
      conditions: 'Circe\r\n\r\n  Madrasi  ',
      options: 'Defence 2',
      metadata: {
        ...emptyMetadata,
        author: 'A. Composer',
        remark: 'line 1\nline 2'
      }
    });
    const value = applied(FEN_A, draft);
    assert.equal(validateFEN(value), true);
    assert.deepEqual(
      readProblem(JSON.stringify(positionContext(value).commands)),
      {
        ...draft,
        stipulation: 'h#2',
        conditions: 'Circe\nMadrasi',
        metadata: { ...draft.metadata }
      }
    );
  });

  test('a structured stipulation is written as sstipulation', () => {
    const value = applied(
      FEN_A,
      problem({ stipulation: 'h#2', structured: true })
    );
    assert.deepEqual(positionContext(value).commands, [
      { keyword: 'sstipulation', value: 'h#2' }
    ]);
  });

  test('applying again replaces every earlier problem command', () => {
    const first = applied(
      FEN_A,
      problem({
        stipulation: 'h#2',
        conditions: 'Circe',
        options: 'Defence 2',
        metadata: { ...emptyMetadata, author: 'Old', twin: 'Rotate 90' }
      })
    );
    const second = applied(first, problem({ stipulation: '#3' }));
    assert.deepEqual(positionContext(second).commands, [
      { keyword: 'stipulation', value: '#3' }
    ]);
    assert.equal(
      parseFEN(second).flat().join(''),
      parseFEN(FEN_A).flat().join('')
    );
  });

  test('an empty draft strips every problem command', () => {
    const first = applied(
      FEN_A,
      problem({ stipulation: 'h#2', conditions: 'Circe' })
    );
    const cleared = applied(first, problem());
    assert.deepEqual(positionContext(cleared).commands, []);
  });

  test('the status line reflects error, dirty and saved states', () => {
    assert.deepEqual(
      problemStatus({ field: 'position', message: 'Bad position' }, true, true),
      { state: 'error', status: 'Bad position' }
    );
    assert.deepEqual(
      problemStatus({ field: 'conditions', message: 'x' }, false, false),
      { state: 'error', status: 'Review the highlighted section.' }
    );
    assert.deepEqual(problemStatus(null, true, true), {
      state: 'dirty',
      status: 'Changes are not on the board yet.'
    });
    assert.deepEqual(problemStatus(null, false, true), {
      state: 'saved',
      status: 'Applied to the board.'
    });
    assert.deepEqual(problemStatus(null, false, false), {
      state: 'saved',
      status: 'The board shows this problem.'
    });
  });
});
