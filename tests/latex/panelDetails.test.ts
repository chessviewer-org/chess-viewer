import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { createPosition } from '@/modules/latex/project/positions';
import { DEFAULT_SETTINGS } from '@/modules/latex/project/projectModel';
import { BulkActions } from '@/views/latex/components/BulkActions';
import { MarkField } from '@/views/latex/components/controls/MarkField';
import { DiagramProperties } from '@/views/latex/components/DiagramEditor/DiagramProperties';
import { MetadataFields } from '@/views/latex/components/DiagramEditor/MetadataFields';
import { ProblemSection } from '@/views/latex/components/DiagramEditor/ProblemSection';
import { DocumentOptions } from '@/views/latex/components/SettingsPanel/DocumentOptions';
import { PackagePicker } from '@/views/latex/components/SettingsPanel/PackagePicker';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const FEN = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';
const button = (name: string) => screen.getByRole('button', { name });

describe('the actions on selected diagrams', () => {
  const show = (props: object = {}) => {
    const calls: unknown[] = [];
    render(
      h(BulkActions, {
        ids: ['a', 'b'],
        room: 2,
        canFlip: true,
        actions: {
          editSelected: (...args: unknown[]) => void calls.push(args)
        } as never,
        onClear: () => void calls.push('clear'),
        ...props
      })
    );
    return calls;
  };

  test('are shown only for a selection', () => {
    show({ ids: [] });
    assert.equal(document.querySelectorAll('.root').length, 0);
    cleanup();
    show();
    assert.deepEqual(
      screen.getAllByRole('button').map((item) => item.textContent),
      [
        'Edit credits',
        'Duplicate',
        'Flip',
        'Move to start',
        'Move to end',
        'Delete'
      ]
    );
    assert.equal(screen.queryByRole('dialog'), null);
  });

  test('copy only what fits and flip only what can be flipped', () => {
    const locked = (props: object) => {
      show(props);
      const found = ['Duplicate', 'Flip'].map((name) => button(name).disabled);
      cleanup();
      return found;
    };
    assert.deepEqual(locked({}), [false, false]);
    assert.deepEqual(locked({ room: 1, canFlip: false }), [true, true]);
  });

  test('do one thing each', () => {
    const calls = show();
    for (const name of [
      'Duplicate',
      'Flip',
      'Move to start',
      'Move to end',
      'Delete'
    ])
      user.click(button(name));
    const ids = ['a', 'b'];
    assert.deepEqual(calls, [
      [ids, { type: 'duplicate' }],
      [ids, { type: 'flip' }],
      [ids, { type: 'start' }],
      [ids, { type: 'end' }],
      [ids, { type: 'remove' }],
      'clear'
    ]);
  });

  test('change one field of every selected diagram', () => {
    const calls = show();
    user.click(button('Edit credits'));
    const dialog = screen.getByRole('dialog', {
      name: 'Edit selected diagrams (2)'
    });
    assert.equal(dialog.classList.contains('dialogNarrow'), true);
    user.click(screen.getByRole('option', { name: 'Award' }));
    const value = dialog.querySelector('input')!;
    assert.equal(value.getAttribute('maxlength'), '500');
    user.type(value, '1st Prize');
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    dialog.querySelector('form')!.dispatchEvent(submit);
    assert.equal(submit.defaultPrevented, true);
    assert.deepEqual(calls, [
      [['a', 'b'], { type: 'patch', patch: { award: '1st Prize' } }]
    ]);
  });

  test('close the dialog after saving or leaving it', () => {
    show();
    for (const close of ['Apply to selected', 'Close dialog']) {
      user.click(button('Edit credits'));
      assert.ok(screen.getByRole('dialog'));
      user.click(button(close));
      assert.equal(screen.queryByRole('dialog'), null);
    }
  });
});

test('a mark field shows its error and has a colour of its own', () => {
  const show = (error: string | null) => {
    render(
      h(MarkField, {
        label: 'Circles',
        value: 'e4',
        color: '#ff0000',
        placeholder: 'e4 d5',
        error,
        onChange: () => {},
        onColorChange: () => {}
      })
    );
    const field = screen.getByLabelText('Circles');
    const found = [
      document.querySelector('.markField')!.getAttribute('data-invalid'),
      ...['aria-invalid', 'maxlength', 'spellcheck'].map((name) =>
        field.getAttribute(name)
      ),
      field.getAttribute('aria-describedby') !== null
    ];
    assert.equal(screen.getByLabelText('Circles colour').value, '#ff0000');
    cleanup();
    return found;
  };
  assert.deepEqual(show(null), [null, null, '500', 'false', false]);
  assert.deepEqual(show('Not a square'), [
    'true',
    'true',
    '500',
    'false',
    true
  ]);
});

describe('the credits of a diagram', () => {
  const show = (
    settings: object,
    position: object = {},
    style: 'problem' | 'plain' | 'game' = 'problem'
  ) => {
    const patches: unknown[] = [];
    render(
      h(MetadataFields, {
        position: createPosition(FEN, position),
        settings: { ...DEFAULT_SETTINGS, ...settings },
        style,
        patch: (change) => void patches.push(change)
      })
    );
    return patches;
  };
  const labels = () =>
    [...document.querySelectorAll('.fields label')].map(
      ({ textContent }) => textContent
    );
  const chosen = () =>
    screen.getByRole('combobox', { name: 'Caption style' }).textContent;

  test('are those the caption prints', () => {
    show({});
    assert.deepEqual(labels(), ['Stipulation', 'Award', 'Author', 'Source']);
    cleanup();
    show({}, {}, 'plain');
    assert.deepEqual(labels(), ['Stipulation']);
    cleanup();
    show({}, {}, 'game');
    assert.deepEqual(labels(), ['White', 'Black', 'Event', 'Date']);
  });

  test('explain how authors are written for problem diagrams', () => {
    const hint = (latexPackage: string) => {
      show({ latexPackage });
      const text = document.querySelector('.hint')?.textContent ?? null;
      cleanup();
      return text;
    };
    assert.deepEqual(
      [hint('diagram'), hint('skak')],
      ['Surname, First name; ; between authors', null]
    );
  });

  test('follow the document or take a style of their own', () => {
    const patches = show({ latexPackage: 'skak', captionStyle: 'study' });
    assert.equal(chosen(), 'Document default (Study)');
    user.click(screen.getByRole('option', { name: 'Game' }));
    user.click(screen.getByRole('option', { name: /^Document default/ }));
    assert.deepEqual(patches, [
      { captionStyle: 'game' },
      { captionStyle: null }
    ]);
    cleanup();
    show({ latexPackage: 'diagram', captionStyle: 'study' });
    assert.equal(chosen(), 'Document default (Problem)');
    cleanup();
    show({ latexPackage: 'diagram' }, { captionStyle: 'study' });
    assert.equal(chosen(), 'Problem');
    assert.equal(document.querySelectorAll('[data-compact]').length, 1);
  });
});

test('the problem fields show and change their own value', () => {
  const filled = {
    twins: 'b) bKe8→e7',
    condition: 'Circe',
    dedication: 'Dedicated to a friend',
    after: 'after A. Kraemer',
    version: 'Version by the author'
  };
  const patches: unknown[] = [];
  render(
    h(ProblemSection, {
      position: { ...createPosition(FEN), ...filled },
      patch: (change: object) => void patches.push(change)
    })
  );
  const fields = [...document.querySelectorAll('input')];
  assert.deepEqual(
    fields.map((field) => field.value),
    Object.values(filled)
  );
  assert.deepEqual(
    fields.map((field) => field.getAttribute('placeholder')),
    [
      'b) bKe8→e7  c) +wPd2',
      'Circe, Madrasi',
      'Dedicated to John Rice',
      'after A. Kraemer',
      'Version by the author'
    ]
  );
  assert.equal(document.querySelectorAll('.fields.problemFields').length, 1);
  for (const name of [
    'Twins',
    'Fairy condition',
    'Dedication',
    'After',
    'Version'
  ])
    user.type(screen.getByRole('textbox', { name }), `new ${name}`);
  assert.deepEqual(patches, [
    { twins: 'new Twins' },
    { condition: 'new Fairy condition' },
    { dedication: 'new Dedication' },
    { after: 'new After' },
    { version: 'new Version' }
  ]);
});

describe('the sections of a diagram', () => {
  const NONE = { squares: [], rings: [], arrows: [] };
  const show = (props: object = {}, position: object = {}) =>
    render(
      h(DiagramProperties, {
        position: createPosition(FEN, position),
        isGame: false,
        captionInNotes: false,
        marksSupported: true,
        warnings: NONE,
        sections: {
          caption: 'caption fields',
          problem: 'problem fields',
          notes: 'notes fields',
          marks: 'marks fields'
        },
        ...props
      })
    );
  const tabs = () =>
    screen.getAllByRole('tab').map(({ textContent }) => textContent);
  const panel = () => screen.getByRole('tabpanel').textContent;

  afterEach(() => sessionStorage.clear());

  test('are shown one at a time and the open one is remembered', () => {
    show();
    assert.equal(panel(), 'caption fields');
    user.click(screen.getByRole('tab', { name: 'Problem' }));
    assert.equal(panel(), 'problem fields');
    cleanup();
    show();
    assert.equal(panel(), 'problem fields');
    cleanup();
    show({ isGame: true });
    assert.equal(panel(), 'caption fields');
    assert.deepEqual(tabs(), ['Caption', 'Solution', 'Marks']);
  });

  test('count what is filled in behind each tab', () => {
    const filled = {
      twins: 'b) wPd2',
      version: 'x',
      caption: 'x',
      remark: ' ',
      solution: '1.Qh5',
      arrows: 'e2-e4'
    };
    show();
    assert.deepEqual(tabs(), ['Caption', 'Problem', 'Solution', 'Marks']);
    cleanup();
    show({}, filled);
    assert.deepEqual(tabs(), ['Caption', 'Problem2', 'Solution1', 'Marks1']);
    cleanup();
    show({ captionInNotes: true, marksSupported: false }, filled);
    assert.deepEqual(tabs().slice(2), ['Solution2', 'Marks']);
  });

  test('warn about marks that are ignored', () => {
    const warnings = { squares: ['z9'], rings: [], arrows: ['e2'] };
    const label = 'Ignored: z9, e2';
    show({ warnings });
    assert.ok(screen.getByRole('img', { name: label }));
    cleanup();
    show({ warnings, marksSupported: false });
    assert.equal(screen.queryByRole('img', { name: label }), null);
  });
});

test('a fairy position locks every package but the problem one', () => {
  const packages = (fairyPosition: boolean) => {
    render(
      h(PackagePicker, { value: 'skak', fairyPosition, onChange: () => {} })
    );
    const found = screen
      .getAllByRole('radio')
      .map((radio) => [
        radio.querySelector('.packageName')!.textContent,
        radio.getAttribute('aria-checked'),
        radio.disabled,
        radio.getAttribute('title')
      ]);
    cleanup();
    return found;
  };
  const reason = 'Neutral and rotated pieces require diagram.';
  assert.deepEqual(packages(false), [
    ['skak', 'true', false, null],
    ['chessboard', 'false', false, null],
    ['diagram', 'false', false, null]
  ]);
  assert.deepEqual(packages(true), [
    ['skak', 'true', true, reason],
    ['chessboard', 'false', true, reason],
    ['diagram', 'false', false, null]
  ]);
});

test('document options stop at the length a title page takes', () => {
  render(
    h(DocumentOptions, {
      settings: { ...DEFAULT_SETTINGS, mode: 'document' },
      onChange: () => {}
    })
  );
  assert.deepEqual(
    ['Title', 'Document author'].map((label) =>
      screen.getByLabelText(label).getAttribute('maxlength')
    ),
    ['200', '200']
  );
});
