import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { LATEX_MAX_POSITIONS } from 'problemist/latex';
import { createElement as h } from 'react';

import { createPosition } from '@/modules/latex/project/positions';
import { ApplyToAllButton } from '@/views/latex/components/DiagramEditor/ApplyToAllButton';
import { EditorToolbar } from '@/views/latex/components/DiagramEditor/EditorToolbar';
import { NotesSection } from '@/views/latex/components/DiagramEditor/NotesSection';
import { FitNotice } from '@/views/latex/components/SettingsPanel/FitNotice';
import { addPositions, importIncoming } from '@/views/latex/utils/projectMerge';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { LOYD } from './studioFlowSetup';

afterEach(cleanup);

const noop = () => {};
const button = (name: string) => screen.getByRole('button', { name });

test('the fit notice offers the most columns that fit', () => {
  const show = (fit: object, mode: string) => {
    const used: number[] = [];
    render(
      h(FitNotice, {
        fit: {
          fits: false,
          boardMm: 70.4,
          cellMm: 49.6,
          maxColumns: 0,
          ...fit
        },
        mode: mode as never,
        onUseColumns: (columns) => void used.push(columns)
      })
    );
    const text = document.body.textContent;
    const offer = screen.queryByRole('button');
    if (offer) user.click(offer);
    cleanup();
    return { text, used };
  };
  assert.equal(
    show({ fits: true }, 'document').text,
    'Fits: each board is about 70 mm in a 50 mm column.'
  );
  assert.match(
    show({ fits: true }, 'snippet').text,
    /column\. Widths are for a standard article\.$/
  );
  const none = show({}, 'document');
  assert.equal(
    none.text,
    'Boards are about 70 mm wide but each column is only 50 mm, so they will overlap. Choose a smaller board size or smaller margins.'
  );
  assert.deepEqual(none.used, []);
  const one = show({ maxColumns: 1 }, 'snippet');
  assert.match(
    one.text,
    /50 mm, so they will overlap\. Widths are for a standard article\. 1 per row fits\.Use 1 per row$/
  );
  assert.deepEqual(one.used, [1]);
});

describe('the toolbar of a diagram', () => {
  const show = (props: object) => {
    const calls: unknown[] = [];
    const log =
      (name: string) =>
      (...args: unknown[]) =>
        void calls.push([name, ...args]);
    render(
      h(EditorToolbar, {
        number: 2,
        total: 3,
        previousId: 'a',
        nextId: 'c',
        positionId: 'b',
        actions: {
          select: log('select'),
          move: log('move'),
          duplicate: log('duplicate'),
          remove: log('remove')
        } as never,
        onBack: noop,
        view: 'edit',
        onViewChange: log('view'),
        ...props
      })
    );
    return calls;
  };
  const NAMES = [
    'Previous diagram',
    'Next diagram',
    'Move earlier',
    'Move later',
    'Duplicate diagram',
    'Delete diagram'
  ];
  const locked = () => NAMES.filter((name) => button(name).disabled);

  test('acts on this diagram and its neighbours', () => {
    const calls = show({});
    assert.deepEqual(locked(), []);
    for (const name of [...NAMES, 'Print']) user.click(button(name));
    assert.deepEqual(calls, [
      ['select', 'a'],
      ['select', 'c'],
      ['move', 'b', -1],
      ['move', 'b', 1],
      ['duplicate', 'b'],
      ['remove', 'b'],
      ['view', 'print']
    ]);
    assert.equal(button('Edit').getAttribute('aria-pressed'), 'true');
    assert.equal(button('Print').getAttribute('aria-pressed'), 'false');
  });

  test('stops at both ends and at the limit', () => {
    show({ number: 1, previousId: null });
    assert.deepEqual(locked(), ['Previous diagram', 'Move earlier']);
    cleanup();
    show({ number: 3, nextId: null });
    assert.deepEqual(locked(), ['Next diagram', 'Move later']);
    cleanup();
    show({ total: LATEX_MAX_POSITIONS });
    assert.deepEqual(locked(), ['Duplicate diagram']);
  });
});

test('sharing details is confirmed until the button is left', () => {
  const show = (canShare: boolean) =>
    render(h(ApplyToAllButton, { canShare, onApplyToAll: noop }));
  show(false);
  assert.equal(button('Use for all diagrams').disabled, true);
  assert.equal(
    button('Use for all diagrams').getAttribute('title'),
    'Add another diagram to share details'
  );
  cleanup();
  show(true);
  const share = button('Use for all diagrams');
  assert.equal(share.hasAttribute('title'), false);
  share.focus();
  user.click(share);
  assert.equal(share.textContent, 'Copied to every diagram');
  actSync(() => share.blur());
  assert.equal(share.textContent, 'Use for all diagrams');
});

test('notes open by themselves for a solution and say where it is printed', () => {
  const show = (props: object, solution = ' ') => {
    render(
      h(NotesSection, {
        position: { ...createPosition(LOYD), solution },
        open: false,
        isDiagram: false,
        isGame: false,
        solutionsPrinted: false,
        patch: noop,
        ...props
      })
    );
    const area = document.querySelector('textarea')!;
    const result = {
      open: document.querySelector('details')!.hasAttribute('open'),
      rows: Number(area.getAttribute('rows')),
      labels: [...document.querySelectorAll('label')].map(
        (label) => label.textContent
      ),
      hint: document.querySelector('.hint')!.textContent
    };
    cleanup();
    return result;
  };
  assert.deepEqual(show({}), {
    open: false,
    rows: 5,
    labels: ['Caption', 'Remark', 'Solution'],
    hint: 'Turn on Solutions under Document to print it.'
  });
  assert.equal(show({}, '1.Qh5').open, true);
  assert.equal(show({ open: true }).open, true);
  const printed = show({ isDiagram: true, solutionsPrinted: true });
  assert.equal(printed.rows, 3);
  assert.deepEqual(printed.labels, ['Remark', 'Solution']);
  assert.equal(printed.hint, 'Printed in the Solutions section.');
});

test('incoming diagrams fill the free places and known ones are selected', () => {
  const position = (index: number) => ({
    ...createPosition(`8/8/8/8/8/8/8/K6k w - - 0 ${index + 1}`),
    id: `p${index}`
  });
  const many = Array.from({ length: LATEX_MAX_POSITIONS - 1 }, (_, index) =>
    position(index)
  );
  const project = { positions: many, selectedId: 'p0' } as never;
  const added = addPositions(project, [position(200), position(201)]);
  assert.equal(added.positions.length, LATEX_MAX_POSITIONS);
  assert.equal(added.selectedId, 'p200');
  assert.equal(addPositions(added, [position(300)]), added);
  const first = { ...createPosition(LOYD), id: 'loyd' };
  const two = {
    positions: [position(0), first],
    selectedId: 'p0'
  } as never;
  const again = { ...createPosition(LOYD), id: 'again' };
  const chosen = importIncoming(two, [again]);
  assert.equal(chosen.selectedId, 'loyd');
  assert.equal(chosen.positions.length, 2);
  assert.equal(importIncoming(chosen, [again]), chosen);
  assert.equal(importIncoming(two, []), two);
});
