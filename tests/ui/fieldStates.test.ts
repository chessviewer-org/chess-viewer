import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, createRef } from 'react';

import { BackupCodesCard } from '@/modules/auth/mfa/components/BackupCodesCard';
import { ScanQrCard } from '@/modules/auth/mfa/components/ScanQrCard';
import { SetupStartCard } from '@/modules/auth/mfa/components/TwoFactorStatusCards';
import { EditorForm } from '@/modules/history/components/EntryEditorForm';
import { TagEditor } from '@/modules/history/components/TagEditor';
import { Checkbox } from '@/ui/Checkbox';
import { CalendarGrid } from '@/ui/DatePicker/CalendarGrid';
import { TextField } from '@/ui/form/Fields';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const noop = () => {};
const button = (name: string) => screen.getByRole('button', { name });

describe('a text field', () => {
  const show = (props: object) => {
    render(
      h(TextField, { label: 'Name', value: '', onChange: noop, ...props })
    );
    const field = document.querySelector('input, textarea')!;
    const note = field.getAttribute('aria-describedby');
    return {
      field,
      note: note === null ? null : document.getElementById(note)!
    };
  };

  for (const multiline of [false, true])
    test(`${multiline ? 'of many lines' : 'of one line'} explains itself`, () => {
      const plain = show({ multiline });
      assert.equal(plain.note, null);
      assert.equal(document.querySelector('p') === null, true);
      assert.equal(plain.field.hasAttribute('aria-invalid'), false);
      assert.equal(plain.field.classList.contains('mono'), false);
      cleanup();
      const hinted = show({ multiline, hint: 'Short', mono: true });
      assert.equal(hinted.note!.textContent, 'Short');
      assert.equal(hinted.note!.hasAttribute('role'), false);
      assert.equal(hinted.field.classList.contains('mono'), true);
      cleanup();
      const wrong = show({ multiline, hint: 'Short', error: 'Too long' });
      assert.equal(wrong.note!.textContent, 'Too long');
      assert.equal(wrong.note!.getAttribute('role'), 'alert');
      assert.equal(wrong.field.getAttribute('aria-invalid'), 'true');
    });
});

test('a checkbox keeps its own name and looks disabled when it is', () => {
  render(
    h(
      'div',
      null,
      h(Checkbox, { checked: false, onChange: noop, label: 'One', id: 'one' }),
      h(Checkbox, {
        checked: true,
        onChange: noop,
        label: 'Two',
        disabled: true
      })
    )
  );
  const [one, two] = [...document.querySelectorAll('label')];
  assert.equal(one!.getAttribute('for') ?? one!.getAttribute('htmlFor'), 'one');
  assert.deepEqual(
    [one!, two!].map((label) =>
      label.classList.contains('checkboxLabelDisabled')
    ),
    [false, true]
  );
  assert.ok(document.querySelectorAll('input')[1]!.id);
});

describe('the month grid', () => {
  const show = (
    selected: Date | null,
    onSelect: (day: number) => void = noop
  ) =>
    render(
      h(CalendarGrid, {
        gridRef: createRef<HTMLDivElement>(),
        labelId: 'month',
        year: 2026,
        month: 1,
        firstDay: 6,
        daysInMonth: 28,
        focusedDay: 9,
        selected,
        onSelect,
        onKeyDown: noop
      })
    );
  const days = () => [...document.querySelectorAll('[role="gridcell"]')];

  test('starts on the right weekday and has every day once', () => {
    show(null);
    assert.deepEqual(
      days().map((day) => Number(day.textContent)),
      Array.from({ length: 28 }, (_, index) => index + 1)
    );
    const rows = [...document.querySelectorAll('[role="row"]')];
    assert.equal(rows.length, 5);
    assert.equal(rows[0]!.children.length, 7);
    assert.equal(rows[0]!.querySelectorAll('button').length, 1);
    assert.equal(rows[4]!.querySelectorAll('button').length, 6);
    assert.deepEqual(
      days()
        .filter((day) => day.getAttribute('tabindex') === '0')
        .map((day) => day.textContent),
      ['9']
    );
  });

  test('marks the chosen day of this month only', () => {
    const chosen: number[] = [];
    show(new Date(2026, 1, 12), (day) => void chosen.push(day));
    const marked = () =>
      days()
        .filter((day) => day.getAttribute('aria-selected') === 'true')
        .map((day) => day.textContent);
    assert.deepEqual(marked(), ['12']);
    assert.equal(days()[11]!.classList.contains('dpDaySelected'), true);
    assert.equal(days()[10]!.classList.contains('dpDaySelected'), false);
    user.click(days()[27] as HTMLElement);
    assert.deepEqual(chosen, [28]);
    cleanup();
    show(new Date(2026, 2, 12));
    assert.deepEqual(marked(), []);
    cleanup();
    show(new Date(2025, 1, 12));
    assert.deepEqual(marked(), []);
  });

  test('shows which day is today', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 1, 3) });
    show(null);
    assert.deepEqual(
      days()
        .filter((day) => day.classList.contains('dpDayToday'))
        .map((day) => day.textContent),
      ['3']
    );
  });
});

describe('the details of a saved position', () => {
  const entry = {
    id: 4,
    fen: 'BeginProblem\nAuthor Ada\nStipulation h#2\nPieces White Ke1 Black Ke8\nEndProblem',
    createdAt: 1,
    lastActiveAt: 1,
    source: 'manual' as const,
    isFavorite: false
  };

  test('name the problem and save a tag that is still being typed', () => {
    const saved: unknown[] = [];
    render(
      h(EditorForm, {
        entry,
        knownTags: [],
        onClose: () => void saved.push('closed'),
        onSave: (...args: unknown[]) => void saved.push(args)
      })
    );
    assert.equal(
      document.querySelector('p')!.textContent,
      'Popeye problem · 2 pieces · h#2 · Ada'
    );
    user.type(document.querySelectorAll('input')[1]!, 'mate, circe');
    user.click(button('Save'));
    assert.deepEqual(saved, [
      [4, { title: '', note: '', tags: ['mate', 'circe'] }],
      'closed'
    ]);
    cleanup();
    render(
      h(EditorForm, {
        entry: { ...entry, fen: '8/8/8/8/8/8/8/K6k w - - 0 1' },
        knownTags: [],
        onClose: noop,
        onSave: noop
      })
    );
    assert.equal(
      document.querySelector('p')!.textContent,
      'Standard chess · 2 pieces'
    );
  });

  test('suggest up to eight tags that are not used yet', () => {
    const show = (knownTags: string[], tags: string[]) => {
      render(
        h(TagEditor, {
          tags,
          knownTags,
          draft: '',
          onDraftChange: noop,
          onTagsChange: noop
        })
      );
      const offered = [...document.querySelectorAll('.suggestion')].map(
        (tag) => tag.textContent
      );
      const box = document.querySelector('.suggestions') !== null;
      cleanup();
      return { offered, box };
    };
    const known = Array.from({ length: 10 }, (_, index) => `t${index}`);
    assert.deepEqual(
      show(known, ['T0']).offered,
      known.slice(1, 9).map((tag) => `+ ${tag}`)
    );
    assert.equal(show(['one'], []).box, true);
    assert.equal(show(['one'], ['one']).box, false);
  });
});

describe('two-factor sign-in', () => {
  const scan = (verifyCode: string, isSubmitting = false) => {
    const typed: string[] = [];
    render(
      h(ScanQrCard, {
        totpUri: 'otpauth://totp/x?secret=ABC',
        secret: null,
        verifyCode,
        isSubmitting,
        onCodeChange: (code) => void typed.push(code),
        onVerify: noop
      })
    );
    return typed;
  };

  test('takes a code of six digits and nothing else', () => {
    const typed = scan('12345');
    assert.equal(button('Verify and Enable').disabled, true);
    assert.equal(document.querySelector('code') === null, true);
    user.type(document.querySelector('input')!, '12a 3b');
    assert.equal(typed.at(-1), '123');
    cleanup();
    scan('123456');
    assert.equal(button('Verify and Enable').disabled, false);
    cleanup();
    scan('123456', true);
    assert.equal(button('Verifying...').disabled, true);
  });

  test('is offered only where the server can do it', () => {
    const show = (isSubmitting: boolean, isMfaUnavailable: boolean) => {
      render(
        h(SetupStartCard, { isSubmitting, isMfaUnavailable, onStart: noop })
      );
      const shown = [
        document.querySelector('p')!.textContent,
        document.querySelector('button')!.textContent,
        screen.getByRole('button').disabled
      ];
      cleanup();
      return shown;
    };
    const ready = 'Not enabled. We recommend turning this on.';
    assert.deepEqual(show(false, false), [ready, 'Set up 2FA', false]);
    assert.deepEqual(show(true, false), [ready, 'Starting…', true]);
    assert.deepEqual(show(false, true), [
      'Two-factor sign-in is not available on this server.',
      'Set up 2FA',
      true
    ]);
  });

  test('confirms only the backup code that was copied', () => {
    render(
      h(BackupCodesCard, {
        backupCodes: ['aaa', 'bbb'],
        copiedCode: 'bbb',
        onCopy: noop,
        onDownload: noop,
        onDone: noop
      })
    );
    const icon = (name: string) => button(name).querySelector('svg')!;
    assert.equal(icon('Copied bbb').classList.contains('checkIcon'), true);
    assert.equal(icon('Copy aaa').classList.contains('copyIcon'), true);
  });
});
