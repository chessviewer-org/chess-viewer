import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import { parseFEN, positionContext } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { type ComponentProps, createElement as h } from 'react';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import { EnginePanel } from '@/modules/analysis/components/EnginePanel';
import { EngineSettings } from '@/modules/analysis/components/EngineSettings';
import { PopeyeMoveChoices } from '@/modules/analysis/components/PopeyeMoveChoices';
import { createAnalysisTree } from '@/modules/analysis/tree/operations';

import { actSync } from '@tests/support/dom';
import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

const FEN = '8/8/8/8/8/8/8/K6k w - - 0 1';

afterEach(cleanup);

describe('engine panel', () => {
  let calls: unknown[][] = [];
  const ARROWS = [{ from: [6, 4], to: [4, 4] }] as unknown as BoardArrow[];

  const props = (
    extra: Partial<ComponentProps<typeof EnginePanel>> = {}
  ): ComponentProps<typeof EnginePanel> => ({
    active: true,
    busy: true,
    id: 'engine',
    onClose,
    closing: false,
    entering: false,
    arrows: ARROWS,
    onArrows,
    enabled: true,
    onEnabledChange: (value) => calls.push(['enabled', value]),
    progress: 41.6,
    score: '+1.2',
    scoreLabel: 'Evaluation +1.2',
    scoreTitle: 'White',
    name: 'Stockfish 19',
    shortName: 'SF 19',
    badge: 'WASM',
    status: 'Depth 12',
    settings: h('input', { 'aria-label': 'Hash' }),
    rulesEnabled: false,
    onRulesChange: (value) => calls.push(['rules', value]),
    history: {
      tree: createAnalysisTree({
        board: parseFEN(FEN),
        metadata: positionContext(FEN)
      }),
      onSelect: () => {},
      onEdit: () => {},
      canRestore: false,
      onRestore: () => {}
    },
    lineCount: 3,
    children: null,
    ...extra
  });
  const onClose = () => calls.push(['close']);
  const onArrows = (arrows: readonly BoardArrow[]) =>
    calls.push(['arrows', arrows.length]);

  const settings = () =>
    screen.getByRole('button', { name: 'Engine settings' });
  const isOpen = () => settings().getAttribute('aria-expanded');
  const popover = () =>
    document.getElementById(settings().getAttribute('aria-controls')!)!;

  beforeEach(() => {
    calls = [];
  });

  test('shows its arrows while active and clears them when it goes', () => {
    const view = render(h(EnginePanel, props()));
    view.rerender(h(EnginePanel, props({ active: false })));
    view.rerender(h(EnginePanel, props()));
    cleanup();
    assert.deepEqual(calls, [
      ['arrows', 1],
      ['arrows', 0],
      ['arrows', 1],
      ['arrows', 0]
    ]);
  });

  test('reports progress, state and the number of lines', () => {
    const { container, rerender } = render(h(EnginePanel, props()));
    const bar = screen.getByRole('progressbar');
    const fill = () =>
      bar.querySelector('span')!.style.getPropertyValue('width');
    assert.deepEqual(
      ['aria-valuemin', 'aria-valuemax', 'aria-valuenow'].map((name) =>
        bar.getAttribute(name)
      ),
      ['0', '100', '42']
    );
    assert.equal(fill(), '41.6%');
    const panel = container.querySelector('#engine')!;
    assert.equal(panel.getAttribute('aria-busy'), 'true');
    assert.equal(
      container
        .querySelector('[data-analysis-results]')!
        .style.getPropertyValue('--analysis-line-count'),
      '3'
    );
    rerender(h(EnginePanel, props({ progress: undefined, active: false })));
    assert.equal(bar.hasAttribute('aria-valuenow'), false);
    assert.equal(fill(), '0%');
    assert.equal(panel.getAttribute('aria-busy'), 'false');
    assert.equal(panel.hasAttribute('hidden'), true);
  });

  test('settings open, close and stay unreachable while closed', () => {
    const view = render(h(EnginePanel, props()));
    const closed = () => [
      isOpen(),
      popover().getAttribute('data-open'),
      popover().getAttribute('aria-hidden'),
      popover().hasAttribute('inert')
    ];
    assert.deepEqual(closed(), ['false', 'false', 'true', true]);
    user.click(settings());
    assert.deepEqual(closed(), ['true', 'true', 'false', false]);
    user.click(settings());
    assert.equal(isOpen(), 'false');
    user.click(settings());
    view.rerender(h(EnginePanel, props({ active: false })));
    view.rerender(h(EnginePanel, props()));
    assert.equal(isOpen(), 'false');
  });

  test('Escape closes the settings first and the panel after that', () => {
    const outer: string[] = [];
    const { container } = render(h(EnginePanel, props()));
    container.addEventListener('keydown', () => outer.push('key'));
    const input = popover().querySelector('input')!;
    calls = [];
    user.click(settings());
    assert.equal(settings().className.trim().split(/\s+/).length, 2);
    input.focus();
    assert.equal(user.keyDown(input, 'a'), true);
    assert.equal(isOpen(), 'true');
    assert.deepEqual(outer, ['key']);
    assert.equal(user.keyDown(input, 'Escape'), false);
    assert.equal(isOpen(), 'false');
    assert.equal(settings().className.trim().split(/\s+/).length, 1);
    assert.equal(
      document.activeElement?.getAttribute('aria-label'),
      'Engine settings'
    );
    assert.deepEqual(calls, []);
    assert.equal(user.keyDown(settings(), 'Escape'), false);
    assert.deepEqual(calls, [['close']]);
    assert.deepEqual(outer, ['key']);
  });

  test('Escape is left to a list that is open inside', () => {
    render(
      h(
        EnginePanel,
        props({
          settings: h('input', { role: 'combobox', 'aria-expanded': 'true' })
        })
      )
    );
    calls = [];
    user.keyDown(popover().querySelector('[role="combobox"]')!, 'Escape');
    assert.deepEqual(calls, []);
  });

  test('Escape outside the panel closes only open settings', () => {
    const view = render(h(EnginePanel, props({ entering: true })));
    const panel = screen.getByRole('region', { name: 'Computer analysis' });
    assert.equal(panel.getAttribute('data-analysis-entering'), 'true');
    view.rerender(h(EnginePanel, props()));
    assert.equal(panel.hasAttribute('data-analysis-entering'), false);
    calls = [];
    assert.equal(user.keyDown(document.body, 'Escape'), true);
    user.click(settings());
    const stop = mock.method(Event.prototype, 'stopPropagation');
    assert.equal(user.keyDown(document.body, 'Escape'), false);
    assert.equal(stop.mock.callCount(), 1);
    stop.mock.restore();
    assert.equal(isOpen(), 'false');
    assert.equal(
      document.activeElement?.getAttribute('aria-label'),
      'Engine settings'
    );
    assert.deepEqual(calls, []);
  });

  test('a press outside closes the settings, a press inside does not', () => {
    render(h(EnginePanel, props()));
    const press = (target: ReturnType<typeof settings>) =>
      actSync(() =>
        target.dispatchEvent(new Event('mousedown', { bubbles: true }))
      );
    user.click(settings());
    press(settings());
    assert.equal(isOpen(), 'true');
    press(screen.getByRole('region', { name: 'Computer analysis' }));
    assert.equal(isOpen(), 'false');
  });

  test('the switches report their new value', () => {
    render(h(EnginePanel, props()));
    calls = [];
    user.click(screen.getByRole('switch', { name: 'Enable analysis' }));
    user.click(settings());
    user.click(screen.getByRole('checkbox', { name: 'Enforce chess rules' }));
    assert.deepEqual(calls, [
      ['enabled', false],
      ['rules', true]
    ]);
  });
});

describe('engine settings', () => {
  test('sliders move over the offered choices', () => {
    const changes: unknown[][] = [];
    render(
      h(EngineSettings, {
        searchTimes: [5, 10, 30],
        memorySizes: [16, 32, 64, 128],
        seconds: 30,
        memoryMb: 32,
        onSecondsChange: (value: number) => changes.push(['time', value]),
        onMemoryChange: (value: number) => changes.push(['hash', value])
      })
    );
    const sliders = screen.getAllByRole('slider');
    assert.deepEqual(
      sliders.map((slider) => [
        ...['min', 'max', 'aria-valuetext'].map((name) =>
          slider.getAttribute(name)
        ),
        slider.value,
        slider.disabled
      ]),
      [
        ['0', '2', '30 seconds', '2', false],
        ['0', '3', '32 megabytes', '1', false]
      ]
    );
    user.type(sliders[0]!, '0');
    user.type(sliders[1]!, '3');
    assert.deepEqual(changes, [
      ['time', 5],
      ['hash', 128]
    ]);
  });
});

describe('choosing between Popeye moves', () => {
  const moves = ['e8=Q', 'e8=S'].map((text) => ({ text })) as PopeyeMove[];

  test('opens only for a real choice and returns the picked move', () => {
    const picked: string[] = [];
    const mount = (options: PopeyeMove[]) =>
      render(
        h(PopeyeMoveChoices, {
          moves: options,
          onPick: ({ text }: PopeyeMove) => picked.push(text),
          onCancel: () => picked.push('cancel')
        })
      );
    mount(moves.slice(0, 1));
    assert.equal(screen.queryByRole('dialog') === null, true);
    cleanup();
    mount(moves);
    user.click(screen.getByRole('button', { name: 'e8=S' }));
    assert.deepEqual(picked, ['e8=S']);
    assert.equal(user.keyDown(document.body, 'a'), true);
    assert.equal(
      user.keyDown(document.body, 'Escape', { isComposing: true }),
      true
    );
    assert.deepEqual(picked, ['e8=S']);
    const button = screen.getByRole('button', { name: 'e8=S' });
    assert.equal(user.keyDown(button, 'Escape'), false);
    assert.deepEqual(picked, ['e8=S', 'cancel']);
    cleanup();
    user.keyDown(document.body, 'Escape');
    assert.equal(picked.length, 2);
  });

  test('Escape is taken before anything inside the dialog sees it', () => {
    const seen: string[] = [];
    render(
      h(PopeyeMoveChoices, {
        moves,
        onPick: () => {},
        onCancel: () => seen.push('cancel')
      })
    );
    const button = screen.getByRole('button', { name: 'e8=S' });
    button.addEventListener('keydown', () => seen.push('inside'));
    user.keyDown(button, 'Escape');
    assert.deepEqual(seen, ['cancel']);
    user.keyDown(button, 'a');
    assert.deepEqual(seen, ['cancel', 'inside']);
  });
});
