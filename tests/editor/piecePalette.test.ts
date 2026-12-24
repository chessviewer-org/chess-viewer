import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { usePaletteKeyboard } from '@/modules/board/PiecePalette/hooks/usePaletteKeyboard';
import {
  asColor,
  COLOR_OPTIONS,
  entry,
  pieceGroups,
  TABS
} from '@/modules/fairy/SymbolPalette/fairyPaletteModel';

import { actSync, renderHook } from '@tests/support/dom';
import { FakeElement, fakeWindow, fire } from '@tests/support/editorEnv';

import { track } from './editorSetup';

describe('fairyPaletteModel', () => {
  test('asColor accepts only black and neutral, defaulting to white', () => {
    assert.equal(asColor('b'), 'b');
    assert.equal(asColor('n'), 'n');
    assert.equal(asColor('w'), 'w');
    for (const value of ['', 'x', 'B', null, undefined, 1, {}])
      assert.equal(asColor(value), 'w');
  });

  test('entry names the symbol cell', () => {
    assert.deepStrictEqual(entry('n', 'K', 0), {
      piece: 'nK',
      name: 'neutral king'
    });
    assert.deepStrictEqual(entry('b', 'P', 90), {
      piece: 'bP90',
      name: 'black pawn (90°)'
    });
    assert.deepStrictEqual(entry('w', 'C', 0), {
      piece: 'wC',
      name: 'white circle'
    });
  });

  test('pieceGroups lists six pieces per color in palette order', () => {
    assert.deepStrictEqual(
      pieceGroups(0).map((group) => [
        group.label,
        group.entries.map((e) => e.piece)
      ]),
      [
        ['White', ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP']],
        ['Black', ['bK', 'bQ', 'bR', 'bB', 'bN', 'bP']],
        ['Neutral', ['nK', 'nQ', 'nR', 'nB', 'nN', 'nP']]
      ].map(([label, pieces]) => [
        label,
        (pieces as string[]).map(
          (p) => entry(p[0] as 'w', p[1] as 'K', 0).piece
        )
      ])
    );
  });

  test('pieceGroups applies the rotation to rotatable pieces', () => {
    const white = pieceGroups(90)[0]!;
    assert.deepStrictEqual(
      white.entries.map((e) => e.piece),
      ['wK90', 'wQ90', 'wR90', 'wB90', 'wN90', 'wP90']
    );
  });

  test('COLOR_OPTIONS mirror COLORS', () => {
    assert.deepStrictEqual(COLOR_OPTIONS, [
      { value: 'w', label: 'White' },
      { value: 'b', label: 'Black' },
      { value: 'n', label: 'Neutral' }
    ]);
  });

  test('TABS pair every full label with its mobile short label', () => {
    assert.deepStrictEqual(TABS, [
      { id: 'symbols', label: 'Symbols', shortLabel: 'Symbols' },
      { id: 'named', label: 'Named pieces', shortLabel: 'Named' }
    ]);
  });
});

describe('usePaletteKeyboard', () => {
  interface Opts {
    selected?: string | null;
    fairy?: boolean;
    enabled?: boolean;
    withPick?: boolean;
  }
  const mount = (initial: Opts = {}) => {
    const picks: string[] = [];
    const onPick = (piece: string) => picks.push(piece);
    const h = track(
      renderHook(
        (p: Opts) =>
          usePaletteKeyboard({
            selected: p.selected ?? null,
            fairy: p.fairy ?? false,
            enabled: p.enabled ?? true,
            onPick: p.withPick === false ? undefined : onPick
          }),
        initial
      )
    );
    return { h, picks };
  };
  const press = (props: Record<string, unknown>) => {
    let event!: Event;
    actSync(() => {
      event = fire(fakeWindow, 'keydown', {
        key: '',
        code: '',
        shiftKey: false,
        repeat: false,
        isComposing: false,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        target: null,
        ...props
      });
    });
    return event;
  };

  test('digits pick the symbol in the current color', () => {
    const { picks } = mount();
    const event = press({ key: '2', code: 'Digit2' });
    assert.equal(event.defaultPrevented, true);
    press({ key: '6', code: 'Digit6' });
    assert.deepStrictEqual(picks, ['Q', 'P']);
  });

  test('the physical digit key wins over shifted characters', () => {
    const { picks } = mount();
    press({ key: '@', code: 'Digit2', shiftKey: true });
    assert.deepStrictEqual(picks, ['Q']);
  });

  test('digits keep the selected piece color', () => {
    const { picks } = mount({ selected: 'q' });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['k']);
  });

  test('fairy-only digits need the fairy palette', () => {
    const plain = mount();
    const event = press({ key: '7', code: 'Digit7' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(plain.picks, []);
    plain.h.unmount();
    const fairy = mount({ fairy: true });
    press({ key: '7', code: 'Digit7' });
    assert.deepStrictEqual(fairy.picks, ['wC']);
  });

  test('c cycles colors forward and shift-c backward', () => {
    const { picks } = mount({ selected: 'Q', fairy: true });
    press({ key: 'c', code: 'KeyC' });
    press({ key: 'C', code: 'KeyC', shiftKey: true });
    assert.deepStrictEqual(picks, ['q', 'nQ']);
  });

  test('r rotates from the last picked piece in fairy mode only', () => {
    const fairy = mount({ fairy: true });
    press({ key: 'r', code: 'KeyR' });
    press({ key: 'R', code: 'KeyR', shiftKey: true });
    assert.deepStrictEqual(fairy.picks, ['wP90', 'P']);
    fairy.h.unmount();
    const plain = mount();
    const event = press({ key: 'r', code: 'KeyR' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(plain.picks, []);
  });

  test('ignored events: modifiers, repeat, composing, prevented, text entry', () => {
    const { picks } = mount();
    const input = new FakeElement();
    input.tagName = 'INPUT';
    const dialog = new FakeElement();
    dialog.dialogAncestor = true;
    for (const extra of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { repeat: true },
      { isComposing: true },
      { target: input },
      { target: dialog }
    ]) {
      const event = press({ key: '1', code: 'Digit1', ...extra });
      assert.equal(event.defaultPrevented, false);
    }
    assert.deepStrictEqual(picks, []);
  });

  test('an already prevented keydown is not handled again', () => {
    const { picks } = mount();
    const prior = (event: Event) => event.preventDefault();
    fakeWindow.addEventListener('keydown', prior);
    fakeWindow.listeners.get('keydown')!.delete(prior);
    const first = new Map(fakeWindow.listeners.get('keydown'));
    fakeWindow.listeners.set(
      'keydown',
      new Map<(event: Event) => void, boolean>([[prior, false], ...first])
    );
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, []);
  });

  test('unrelated keys are not consumed', () => {
    const { picks } = mount();
    const event = press({ key: 'x', code: 'KeyX' });
    assert.equal(event.defaultPrevented, false);
    assert.deepStrictEqual(picks, []);
  });

  test('disabled or pick-less hooks register no listener', () => {
    mount({ enabled: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
    mount({ withPick: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
  });

  test('unmounting and disabling remove the listener', () => {
    const { h } = mount();
    assert.equal(fakeWindow.listenerCount('keydown'), 1);
    h.rerender({ enabled: false });
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
    h.rerender({ enabled: true });
    assert.equal(fakeWindow.listenerCount('keydown'), 1);
    h.unmount();
    assert.equal(fakeWindow.listenerCount('keydown'), 0);
  });

  test('the last selected piece keeps its color after deselection', () => {
    const { h, picks } = mount({ selected: 'q' });
    h.rerender({ selected: null });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['k']);
  });

  test('the returned pick forwards and remembers the piece', () => {
    const { h, picks } = mount();
    actSync(() => h.current('r'));
    assert.deepStrictEqual(picks, ['r']);
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['r', 'k']);
  });

  test('a shortcut pick is remembered for the next shortcut', () => {
    const { picks } = mount();
    press({ key: 'c', code: 'KeyC' });
    press({ key: '1', code: 'Digit1' });
    assert.deepStrictEqual(picks, ['p', 'k']);
  });

  test('the returned pick tolerates a missing handler', () => {
    const { h } = mount({ withPick: false });
    actSync(() => h.current('Q'));
    assert.equal(typeof h.current, 'function');
  });
});
