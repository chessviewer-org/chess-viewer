import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STARTING_FEN } from 'problemist';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';

import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import { editSelected } from '@/views/latex/utils/bulkEdits';
import {
  createProjectHistory,
  editProjectHistory,
  redoProjectHistory,
  undoProjectHistory
} from '@/views/latex/utils/projectHistory';

const project = () => {
  const value = createDefaultProject();
  value.positions = Array.from({ length: 5 }, (_, index) =>
    createPosition(STARTING_FEN, {
      caption: String(index + 1),
      author: 'Author ' + index,
      flipped: index % 2 === 0
    })
  );
  value.selectedId = value.positions[2]!.id;
  return value;
};

test('bulk metadata and flip affect only selected diagrams and preserve all unrelated fields', () => {
  const original = project();
  const ids = [original.positions[1]!.id, original.positions[3]!.id];
  const result = editSelected(original, ids, {
    type: 'patch',
    patch: { author: 'New author', source: '' }
  });
  assert.equal(result.positions[0], original.positions[0]);
  assert.equal(result.positions[2], original.positions[2]);
  assert.equal(result.positions[4], original.positions[4]);
  for (const index of [1, 3])
    assert.deepEqual(result.positions[index], {
      ...original.positions[index],
      author: 'New author',
      source: ''
    });
  const flipped = editSelected(result, ids, { type: 'flip' });
  for (const index of [1, 3])
    assert.deepEqual(flipped.positions[index], {
      ...result.positions[index],
      flipped: !result.positions[index]!.flipped
    });
  assert.deepEqual(editSelected(flipped, ids, { type: 'flip' }), result);
});

test('bulk moves preserve the relative order of selected and unselected diagrams', () => {
  const original = project();
  const ids = [original.positions[3]!.id, original.positions[1]!.id];
  const captions = (value: typeof original) =>
    value.positions.map((p) => p.caption);
  const first = editSelected(original, ids, { type: 'start' });
  assert.deepEqual(captions(first), ['2', '4', '1', '3', '5']);
  assert.equal(first.selectedId, original.selectedId);
  assert.equal(editSelected(first, ids, { type: 'start' }), first);
  assert.deepEqual(captions(editSelected(first, ids, { type: 'end' })), [
    '1',
    '3',
    '5',
    '2',
    '4'
  ]);
});

test('bulk deletion retains the active diagram when possible and always selects a surviving id', () => {
  const original = project();
  const result = editSelected(
    original,
    [original.positions[1]!.id, original.positions[3]!.id],
    { type: 'remove' }
  );
  assert.deepEqual(result.positions, [
    original.positions[0],
    original.positions[2],
    original.positions[4]
  ]);
  assert.equal(result.selectedId, original.selectedId);
  const removedActive = editSelected(original, [original.selectedId], {
    type: 'remove'
  });
  assert.ok(
    removedActive.positions.some((p) => p.id === removedActive.selectedId)
  );
  const empty = editSelected(
    original,
    original.positions.map((p) => p.id),
    { type: 'remove' }
  );
  assert.equal(empty.positions.length, 0);
  assert.equal(empty.selectedId, '');
});

test('bulk duplication is atomic at capacity and assigns fresh unique ids', () => {
  const original = project();
  const ids = [original.positions[0]!.id, original.positions[2]!.id];
  const result = editSelected(original, [...ids, ids[0]!], {
    type: 'duplicate'
  });
  assert.equal(result.positions.length, 7);
  assert.equal(new Set(result.positions.map((p) => p.id)).size, 7);
  for (const [index, source] of [
    original.positions[0]!,
    original.positions[2]!
  ].entries())
    assert.deepEqual({ ...result.positions[5 + index], id: source.id }, source);
  const full = project();
  full.positions = Array.from({ length: LATEX_MAX_POSITIONS - 1 }, () =>
    createPosition(STARTING_FEN)
  );
  assert.equal(
    editSelected(full, [full.positions[0]!.id, full.positions[1]!.id], {
      type: 'duplicate'
    }),
    full
  );
  assert.equal(
    editSelected(full, [full.positions[0]!.id], { type: 'duplicate' }).positions
      .length,
    LATEX_MAX_POSITIONS
  );
});

test('every bulk action restores exact snapshots in one Undo/Redo step and no-ops add no history', () => {
  const original = project();
  let history = createProjectHistory(original);
  const ids = [original.positions[0]!.id, original.positions[2]!.id];
  for (const operation of [
    { type: 'flip' },
    { type: 'patch', patch: { award: '1st Prize' } },
    { type: 'duplicate' },
    { type: 'start' },
    { type: 'end' },
    { type: 'remove' }
  ] as const) {
    const before = history;
    history = editProjectHistory(history, (p) =>
      editSelected(p, ids, operation)
    );
    if (history === before) continue;
    assert.equal(undoProjectHistory(history).present, before.present);
    assert.equal(
      redoProjectHistory(undoProjectHistory(history)).present,
      history.present
    );
  }
  assert.equal(editSelected(original, [], { type: 'remove' }), original);
  assert.equal(editSelected(original, ['unknown'], { type: 'flip' }), original);
  assert.equal(
    editSelected(original, [original.positions[0]!.id], {
      type: 'patch',
      patch: { author: original.positions[0]!.author }
    }),
    original
  );
});
