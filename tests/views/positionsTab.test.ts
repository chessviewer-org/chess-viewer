import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement as h } from 'react';

import { PositionsTab } from '@/views/advancedFen/components/PositionsTab';
import { positionRowSpans } from '@/views/advancedFen/utils/positionModel';

import { cleanup, render, screen } from '@tests/support/domEnvironment';

afterEach(cleanup);

const noop = () => {};
const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';
const PROBLEM =
  'BeginProblem\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem';

test('each slot shows its own width, confirmation and tools', () => {
  const fens = [KINGS, PROBLEM, 'x', '  ', ''];
  render(
    h(PositionsTab, {
      fens,
      fenErrors: {},
      duplicateWarning: null,
      favorites: new Set<string>(),
      pastedIndex: 1,
      onUpdateFen: noop,
      onRemoveFen: noop,
      onToggleFavorite: noop,
      onPasteFEN: noop,
      onImportFile: noop,
      onClear: noop
    })
  );
  const cards = [...document.querySelectorAll('.card')];
  const spans = positionRowSpans(fens);
  assert.deepEqual(
    cards.map((card) => card.classList.contains('wide')),
    spans
  );
  assert.equal(new Set(spans).size, 2);
  assert.deepEqual(
    fens.map(
      (_, index) =>
        screen
          .getByRole('button', { name: `Paste into position ${index + 1}` })
          .querySelector('.doneIcon') !== null
    ),
    [false, true, false, false, false]
  );
  assert.deepEqual(
    fens.map(
      (_, index) =>
        screen.queryByRole('button', {
          name: `Remove position ${index + 1}`
        }) !== null
    ),
    [true, true, true, false, false]
  );
});
