import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, useState } from 'react';

import {
  BoardSizeGroup,
  FormatGroup,
  QualityGroup
} from '@/modules/export/ExportOptionGroups';
import { CompositionLegend } from '@/modules/fairy/CompositionLegend';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const click = (name: string) =>
  user.click(screen.getByRole('button', { name }));

test('formats show a check beside the chosen ones only', () => {
  const chosen: string[] = [];
  render(
    h(FormatGroup, {
      selected: ['png'],
      onToggle: (format) => void chosen.push(format)
    })
  );
  assert.deepEqual(pressed(), ['PNG']);
  assert.deepEqual(
    screen
      .getAllByRole('button')
      .map((button) => button.querySelector('svg') !== null),
    [false, true, false]
  );
  for (const name of ['JPEG', 'PNG', 'SVG']) click(name);
  assert.deepEqual(chosen, ['jpeg', 'png', 'svg']);
});

test('quality offers one to four times the size', () => {
  const chosen: number[] = [];
  render(
    h(QualityGroup, {
      value: 3,
      onChange: (quality) => void chosen.push(quality),
      classes: {}
    })
  );
  assert.deepEqual(pressed(), ['3×']);
  for (const name of ['1×', '2×', '3×', '4×']) click(name);
  assert.deepEqual(chosen, [1, 2, 3, 4]);
});

describe('the board size', () => {
  const show = (
    input: string,
    preset: 4 | 6 | 8 | 'custom' = 'custom',
    error: string | null = null
  ) => {
    const calls: unknown[] = [];
    function Host() {
      const [value, setValue] = useState(input);
      return h(BoardSizeGroup, {
        preset,
        customInput: value,
        error,
        onSelectPreset: (next) => void calls.push(next),
        onCustomChange: (next) => {
          calls.push(`typed ${next}`);
          setValue(next);
        },
        classes: {}
      });
    }
    render(h(Host, null));
    const field = document.querySelector('input')!;
    const leave = () => {
      field.focus();
      calls.length = 0;
      field.blur();
      return calls;
    };
    return { field, calls, leave };
  };

  test('marks the chosen size, or the field when it is a custom one', () => {
    const { field } = show('6', 6);
    assert.deepEqual(pressed(), ['6 cm']);
    assert.equal(field.hasAttribute('data-active'), false);
    assert.equal(field.hasAttribute('aria-invalid'), false);
    cleanup();
    const custom = show('5', 'custom', 'Too small');
    assert.deepEqual(pressed(), []);
    assert.equal(custom.field.getAttribute('data-active'), 'true');
    assert.equal(custom.field.getAttribute('aria-invalid'), 'true');
    assert.equal(screen.getAllByText('Too small').length, 1);
  });

  test('takes every tenth and picks the custom size on focus', () => {
    const { field, calls } = show('5');
    assert.equal(field.getAttribute('step'), '0.1');
    field.focus();
    assert.deepEqual(calls, ['custom']);
    for (const size of [4, 6, 8] as const) click(`${size} cm`);
    assert.deepEqual(calls, ['custom', 4, 6, 8]);
  });

  test('settles on a valid size when the field is left', () => {
    const left = (input: string) => {
      const result = [...show(input).leave()];
      cleanup();
      return result;
    };
    assert.deepEqual(left('5.5'), []);
    assert.deepEqual(left('  '), []);
    assert.deepEqual(left('6'), [6]);
    assert.deepEqual(left('2'), [4]);
    assert.deepEqual(left('80'), [8]);
  });
});

describe('the summary of a fairy problem', () => {
  const legend = (fen: string, pieceImages = {}) => {
    render(h(CompositionLegend, { fen, pieceImages }));
    const text = document.body.textContent;
    return text;
  };

  test('names only what the problem has', () => {
    assert.equal(legend('8/8/8/8/8/8/8/K6k w - - 0 1'), '');
    cleanup();
    const plain = legend(
      'BeginProblem\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem'
    );
    assert.equal(plain, 'Stipulationh#2Pieces(1+1)');
    assert.equal(document.querySelector('details') === null, true);
    assert.equal(document.querySelector('p') === null, true);
  });

  test('lists its author, conditions, twins and fairy pieces', () => {
    const text = legend(
      [
        'BeginProblem',
        'Author Ada',
        'Stipulation h#2',
        'Condition Circe',
        'Pieces White Ke1 Gb2 Black Ke8',
        'Twin Move b2 b3',
        'EndProblem'
      ].join('\n')
    );
    for (const part of [
      'Ada',
      'ConditionsCirce',
      'Fairy pieces (1)',
      'Twins ('
    ])
      assert.ok(text.includes(part), `${part} in ${text}`);
    assert.equal(
      document.querySelector('summary')!.textContent.split(' · ').length,
      2
    );
    assert.equal(document.querySelectorAll('ul').length, 2);
  });
});
