import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { positionContext } from '@/lib/chess/fenParser';
import { useProblemDraft } from '@/modules/fairy/hooks/useProblemDraft';
import { type ProblemFields } from '@/modules/fairy/problemModel';

import { applied, FEN_A, FEN_B } from '@tests/support/appDataFixtures';
import { actSync, renderHook } from '@tests/support/dom';

describe('problem draft', () => {
  const withProblem = (fen: string, fields: Partial<ProblemFields>) =>
    applied(fen, {
      stipulation: '',
      structured: false,
      conditions: '',
      options: '',
      metadata: { author: '', title: '', origin: '', remark: '', twin: '' },
      ...fields
    });
  const SOLVED = withProblem(FEN_A, {
    stipulation: 'h#2',
    conditions: 'Circe'
  });

  function setup(fen: string) {
    const applied: string[] = [];
    const h = renderHook(
      (value: string) =>
        useProblemDraft(value, (position) => applied.push(position)),
      fen
    );
    return { h, applied };
  }

  test('the draft starts from the commands of the position and is clean', () => {
    const { h } = setup(SOLVED);
    assert.equal(h.current.draft.stipulation, 'h#2');
    assert.equal(h.current.draft.conditions, 'Circe');
    assert.equal(h.current.isDirty, false);
    assert.deepEqual(
      [h.current.state, h.current.status],
      ['saved', 'The board shows this problem.']
    );
    h.unmount();
  });

  test('editing makes the draft dirty and saving applies it exactly once', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: '#3' }));
    assert.equal(h.current.isDirty, true);
    assert.equal(h.current.state, 'dirty');
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    assert.equal(positionContext(applied[0] ?? '').commands?.[0]?.value, '#3');
    assert.equal(h.current.isDirty, false);
    assert.equal(h.current.status, 'Applied to the board.');
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    h.unmount();
  });

  test('saving an untouched draft does nothing', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    h.unmount();
  });

  test('setters update their own field, and metadata merges without losing others', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.setConditions('Madrasi'));
    actSync(() => h.current.setOptions('Defence 1'));
    actSync(() => h.current.updateMetadata('author', 'Me'));
    actSync(() => h.current.updateMetadata('title', 'Study'));
    assert.equal(h.current.draft.conditions, 'Madrasi');
    assert.equal(h.current.draft.options, 'Defence 1');
    assert.equal(h.current.draft.metadata.author, 'Me');
    assert.equal(h.current.draft.metadata.title, 'Study');
    h.unmount();
  });

  test('an invalid field blocks the save, reports the error and focuses that input', () => {
    const { h, applied } = setup(SOLVED);
    let focused = 0;
    Reflect.set(h.current.refs.conditions, 'current', {
      focus: () => focused++
    });
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    assert.equal(focused, 1);
    assert.equal(h.current.state, 'error');
    assert.equal(
      h.current.fieldError('conditions'),
      'Popeye does not recognise the condition “Bogus”, or the abbreviation is ambiguous.'
    );
    assert.equal(h.current.fieldError('options'), null);
    h.unmount();
  });

  test('editing after an error clears it and a corrected draft then applies', () => {
    const { h, applied } = setup(SOLVED);
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    actSync(() => h.current.setConditions('Madrasi'));
    assert.equal(h.current.error, null);
    actSync(() => h.current.saveProblem());
    assert.equal(applied.length, 1);
    h.unmount();
  });

  test('a position-level error does not try to focus an input', () => {
    const { h, applied } = setup('broken');
    actSync(() => h.current.update({ stipulation: 'h#2' }));
    actSync(() => h.current.saveProblem());
    assert.deepEqual(applied, []);
    assert.equal(h.current.error?.field, 'position');
    assert.equal(
      h.current.status,
      'Correct the position notation before applying this problem.'
    );
    h.unmount();
  });

  test('discard restores the last saved draft and clears the error', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.setConditions('Bogus'));
    actSync(() => h.current.saveProblem());
    actSync(() => h.current.discard());
    assert.equal(h.current.draft.conditions, 'Circe');
    assert.equal(h.current.error, null);
    assert.equal(h.current.isDirty, false);
    h.unmount();
  });

  test('a position with different commands reloads the draft and drops pending edits', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender(
      withProblem(FEN_A, { stipulation: '#5', conditions: 'Madrasi' })
    );
    assert.equal(h.current.draft.stipulation, '#5');
    assert.equal(h.current.draft.conditions, 'Madrasi');
    assert.equal(h.current.isDirty, false);
    h.unmount();
  });

  test('a board-only change with the same commands keeps the edits in progress', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender(withProblem(FEN_B, { stipulation: 'h#2', conditions: 'Circe' }));
    assert.equal(h.current.draft.stipulation, 'edited');
    assert.equal(h.current.isDirty, true);
    h.unmount();
  });

  test('an invalid position keeps the current draft instead of resetting it', () => {
    const { h } = setup(SOLVED);
    actSync(() => h.current.update({ stipulation: 'edited' }));
    h.rerender('garbage');
    assert.equal(h.current.draft.stipulation, 'edited');
    h.unmount();
  });
});
