import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { createPosition } from '@/modules/latex/project/positions';
import { type StudioPosition } from '@/modules/latex/project/projectModel';
import { MarksSection } from '@/views/latex/components/DiagramEditor/MarksSection';
import { NotesSection } from '@/views/latex/components/DiagramEditor/NotesSection';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

import { LOYD } from './studioFlowSetup';

afterEach(cleanup);

const position = createPosition(LOYD);

describe('diagram notes', () => {
  function show(isGame: boolean, isDiagram: boolean) {
    const patches: Partial<StudioPosition>[] = [];
    render(
      h(NotesSection, {
        position,
        open: true,
        isDiagram,
        isGame,
        solutionsPrinted: false,
        patch: (change: Partial<StudioPosition>) => void patches.push(change)
      })
    );
    return patches;
  }

  test('each field changes its own value', () => {
    const patches = show(true, true);
    user.type(
      screen.getByLabelText('Caption under the board'),
      'after 23...Qxd4'
    );
    user.type(screen.getByLabelText('Remark'), 'C+');
    user.type(screen.getByLabelText(/^Solution/), '1.Qh5!');
    assert.deepEqual(patches, [
      { caption: 'after 23...Qxd4' },
      { remark: 'C+' },
      { solution: '1.Qh5!' }
    ]);
  });

  test('a printed problem has no caption of its own', () => {
    show(false, true);
    assert.deepEqual(
      [...document.querySelectorAll('input')].map((input) =>
        input.getAttribute('placeholder')
      ),
      ['Correction, C+ (Popeye), notes']
    );
  });
});

describe('diagram marks', () => {
  test('squares, circles and arrows each keep their own colour', () => {
    const patches: Partial<StudioPosition>[] = [];
    render(
      h(MarksSection, {
        position,
        open: true,
        supported: true,
        warnings: { squares: [], rings: [], arrows: [] },
        patch: (change: Partial<StudioPosition>) => void patches.push(change)
      })
    );
    const colors = [...document.querySelectorAll('input[type="color"]')];
    assert.equal(colors.length, 3);
    for (const [index, color] of colors.entries())
      user.type(color, `#00000${index}`);
    assert.deepEqual(patches, [
      { squareColor: '#000000' },
      { ringColor: '#000001' },
      { arrowColor: '#000002' }
    ]);
  });
});
