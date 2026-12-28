import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  createDefaultProject,
  createPosition
} from '@/modules/latex/project/positions';
import {
  patchPosition,
  patchSettings,
  selectPosition
} from '@/views/latex/utils/projectEdits';
import {
  createProjectHistory,
  EDIT_GROUP_DELAY_MS,
  editProjectHistory,
  endProjectEdit,
  navigateProjectHistory,
  redoProjectHistory,
  undoProjectHistory
} from '@/views/latex/utils/projectHistory';
import { addPositions } from '@/views/latex/utils/projectMerge';

const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';
const projectWithBoard = () =>
  addPositions(createDefaultProject(), [createPosition(FEN)]);

describe('LaTeX document history', () => {
  test('an empty history cannot undo or redo and keeps the original project', () => {
    const project = createDefaultProject();
    const history = createProjectHistory(project);
    assert.equal(history.present, project);
    assert.equal(undoProjectHistory(history), history);
    assert.equal(redoProjectHistory(history), history);
    assert.equal(endProjectEdit(history), history);
  });

  test('typing in one field forms one reversible edit', () => {
    const project = projectWithBoard();
    const id = project.selectedId;
    let history = createProjectHistory(project);
    for (const [index, caption] of ['H', 'He', 'Hel', 'Hello'].entries()) {
      history = editProjectHistory(
        history,
        (p) => patchPosition(p, id, { caption }),
        'caption',
        1000 + index * 100
      );
    }
    assert.equal(history.past.length, 1);
    assert.equal(history.present.positions[0]!.caption, 'Hello');
    const undone = undoProjectHistory(history);
    assert.equal(undone.present, project);
    assert.equal(redoProjectHistory(undone).present, history.present);
  });

  test('pauses, changing fields, blur and moving backwards in time separate typing groups', () => {
    const project = projectWithBoard();
    const id = project.selectedId;
    const change = (caption: string) => (p: typeof project) =>
      patchPosition(p, id, { caption });
    let history = createProjectHistory(project);
    history = editProjectHistory(history, change('a'), 'caption', 1000);
    history = editProjectHistory(
      history,
      change('b'),
      'caption',
      1000 + EDIT_GROUP_DELAY_MS + 1
    );
    history = editProjectHistory(history, change('c'), 'author', 2000);
    history = editProjectHistory(
      endProjectEdit(history),
      change('d'),
      'author',
      2001
    );
    history = editProjectHistory(history, change('e'), 'author', 1000);
    assert.equal(history.past.length, 5);
    assert.equal(
      undoProjectHistory(history).present.positions[0]!.caption,
      'd'
    );
  });

  test('a new edit after Undo discards the abandoned Redo branch', () => {
    const project = createDefaultProject();
    let history = editProjectHistory(createProjectHistory(project), (p) =>
      patchSettings(p, { title: 'First' })
    );
    history = editProjectHistory(history, (p) =>
      patchSettings(p, { title: 'Second' })
    );
    history = undoProjectHistory(history);
    const abandoned = history.future[0];
    history = editProjectHistory(history, (p) =>
      patchSettings(p, { title: 'Replacement' })
    );
    assert.equal(history.future.length, 0);
    assert.equal(redoProjectHistory(history), history);
    assert.equal(undoProjectHistory(history).present.settings.title, 'First');
    assert.equal(abandoned!.settings.title, 'Second');
  });

  test('no-op edits leave the Redo branch and history untouched', () => {
    let history = editProjectHistory(
      createProjectHistory(createDefaultProject()),
      (p) => patchSettings(p, { title: 'Book' })
    );
    history = undoProjectHistory(history);
    const same = editProjectHistory(history, (p) =>
      patchSettings(p, { title: '' })
    );
    assert.equal(same, history);
    assert.equal(redoProjectHistory(same).present.settings.title, 'Book');
  });

  test('browsing diagrams does not create edits or erase Redo', () => {
    const project = addPositions(projectWithBoard(), [createPosition(FEN)]);
    let history = editProjectHistory(createProjectHistory(project), (p) =>
      patchSettings(p, { title: 'Book' })
    );
    history = undoProjectHistory(history);
    const browsed = navigateProjectHistory(history, (p) =>
      selectPosition(p, p.positions[0]!.id)
    );
    assert.equal(browsed.present.selectedId, project.positions[0]!.id);
    assert.equal(browsed.past.length, 0);
    assert.equal(browsed.future, history.future);
    assert.equal(redoProjectHistory(browsed).present.settings.title, 'Book');
  });

  test('every state in a long session survives undo and redo without mutating earlier states', () => {
    let history = createProjectHistory(projectWithBoard());
    const states = [history.present];
    for (let index = 0; index < 500; index++) {
      history = editProjectHistory(history, (p) =>
        patchSettings(p, { title: 'Collection ' + index })
      );
      states.push(history.present);
    }
    for (let index = states.length - 2; index >= 0; index--) {
      history = undoProjectHistory(history);
      assert.equal(history.present, states[index]);
    }
    assert.equal(history.present.settings.title, '');
    for (let index = 1; index < states.length; index++) {
      history = redoProjectHistory(history);
      assert.equal(history.present, states[index]);
      assert.equal(states[index]!.settings.title, 'Collection ' + (index - 1));
    }
    assert.equal(history.future.length, 0);
  });

  test('a freshly opened project has an independent history', () => {
    const first = editProjectHistory(
      createProjectHistory(projectWithBoard()),
      (p) => patchSettings(p, { title: 'First' })
    );
    const next = createProjectHistory(projectWithBoard());
    assert.notEqual(next.present.id, first.present.id);
    assert.equal(undoProjectHistory(next), next);
    assert.equal(redoProjectHistory(next), next);
    assert.equal(first.present.settings.title, 'First');
  });
});
