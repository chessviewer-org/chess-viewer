import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, useState } from 'react';

import { SearchField } from '@/modules/fairy/SearchField';
import { TagEditor } from '@/modules/history/components/TagEditor';
import { SectionTabs } from '@/ui/SectionTabs/SectionTabs';
import { PlaybackControls } from '@/views/advancedFen/components/PlaybackControls';

import { actSync } from '@tests/support/dom';
import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';

const button = (name: string) => screen.getByRole('button', { name });

describe('section tabs', () => {
  afterEach(cleanup);

  function Tabs() {
    const [value, setValue] = useState('a');
    return h(SectionTabs, {
      id: 'demo',
      label: 'Demo',
      value,
      onChange: setValue,
      tabs: ['a', 'b', 'c'].map((id) => ({ id, label: id.toUpperCase() }))
    });
  }

  const selected = () =>
    screen
      .getAllByRole('tab')
      .filter((tab) => tab.getAttribute('aria-selected') === 'true')
      .map((tab) => tab.textContent);

  test('arrows wrap, Home and End jump and focus follows', () => {
    render(h(Tabs, null));
    screen.getByRole('tab', { name: 'A' }).focus();
    const steps = [
      ['ArrowLeft', 'C'],
      ['ArrowRight', 'A'],
      ['ArrowRight', 'B'],
      ['ArrowLeft', 'A'],
      ['End', 'C'],
      ['Home', 'A']
    ] as const;
    for (const [key, expected] of steps) {
      assert.equal(user.keyDown(document.activeElement!, key), false, key);
      assert.deepEqual(selected(), [expected], key);
      assert.equal(document.activeElement!.textContent, expected, key);
    }
    assert.equal(user.keyDown(document.activeElement!, 'x'), true);
    assert.deepEqual(selected(), ['A']);
  });

  test('only the selected tab is in the Tab order', () => {
    render(h(Tabs, null));
    user.click(screen.getByRole('tab', { name: 'B' }));
    assert.deepEqual(
      screen.getAllByRole('tab').map((tab) => tab.getAttribute('tabindex')),
      ['-1', '0', '-1']
    );
  });
});

describe('tag editor', () => {
  afterEach(cleanup);

  function mount(tags: string[], draft: string, knownTags: string[] = []) {
    const changes: string[][] = [];
    const drafts: string[] = [];
    render(
      h(TagEditor, {
        tags,
        knownTags,
        draft,
        onDraftChange: (next: string) => drafts.push(next),
        onTagsChange: (next: string[]) => changes.push(next)
      })
    );
    return { changes, drafts };
  }

  test('Enter or a comma adds every listed tag once', () => {
    for (const key of ['Enter', ',']) {
      const { changes, drafts } = mount(['mate'], 'study, Mate , endgame');
      user.keyDown(screen.getByRole('textbox'), 'a');
      assert.deepEqual(changes, []);
      assert.equal(user.keyDown(screen.getByRole('textbox'), key), false, key);
      assert.deepEqual(changes, [['mate', 'study', 'endgame']]);
      assert.deepEqual(drafts, ['']);
      cleanup();
    }
  });

  test('removes a tag', () => {
    const { changes } = mount(['mate', 'study'], '');
    user.click(button('Remove tag mate'));
    assert.deepEqual(changes, [['study']]);
  });

  test('suggests at most eight known tags that are not used yet', () => {
    const known = ['MATE', ...Array.from({ length: 9 }, (_, i) => `t${i}`)];
    const { changes } = mount(['mate'], '', known);
    const offered = screen
      .getAllByRole('button')
      .map((entry) => entry.textContent)
      .filter((text) => text.startsWith('+'));
    assert.deepEqual(
      offered,
      Array.from({ length: 8 }, (_, i) => `+ t${i}`)
    );
    user.click(button('+ t3'));
    assert.deepEqual(changes, [['mate', 't3']]);
  });
});

describe('playback controls', () => {
  afterEach(cleanup);

  function mount(extra: Record<string, unknown> = {}) {
    const calls: unknown[] = [];
    render(
      h(PlaybackControls, {
        isPlaying: false,
        interval: 2,
        showIntervalMenu: true,
        intervalOptions: [1, 2, 5],
        currentIndex: 0,
        totalCount: 3,
        onTogglePlay: () => calls.push('toggle'),
        onSetInterval: (value: number) => calls.push(value),
        onToggleIntervalMenu: () => calls.push('menu'),
        onPrevious: () => calls.push('previous'),
        onNext: () => calls.push('next'),
        ...extra
      })
    );
    return calls;
  }

  test('each control reports its own action', () => {
    const calls = mount();
    user.click(button('Previous'));
    user.click(button('Play'));
    user.click(button('Next'));
    user.click(button('Playback interval: 2 seconds'));
    user.click(screen.getByRole('menuitemradio', { name: '5s' }));
    assert.deepEqual(calls, ['previous', 'toggle', 'next', 'menu', 5]);
  });

  test('marks the current interval', () => {
    mount();
    assert.deepEqual(
      screen
        .getAllByRole('menuitemradio')
        .map((item) => item.getAttribute('aria-checked')),
      ['false', 'true', 'false']
    );
  });

  test('a single position cannot be stepped and playing offers Pause', () => {
    mount({ totalCount: 1, isPlaying: true, showIntervalMenu: false });
    assert.equal(button('Previous').disabled, true);
    assert.equal(button('Next').disabled, true);
    assert.equal(button('Pause').disabled, false);
    assert.equal(screen.getAllByRole('menu').length, 0);
  });
});

describe('fairy search field', () => {
  afterEach(cleanup);

  function mount(width: number, value = '') {
    const changes: string[] = [];
    const { container } = render(
      h(SearchField, {
        label: 'Search pieces',
        placeholder: 'Search…',
        value,
        onChange: (next: string) => changes.push(next)
      })
    );
    layout(container.querySelector('.slot')!, {
      top: 0,
      left: 0,
      width,
      height: 20
    });
    return { changes, search: container.querySelector('search')! };
  }

  const triggers = () =>
    screen.getAllByRole('button', { name: /^Search pieces/ });

  test('collapses to a button only below its minimum width', () => {
    const wide = mount(108);
    assert.equal(triggers().length, 0);
    assert.equal(wide.search.hasAttribute('hidden'), false);
    cleanup();
    const narrow = mount(107);
    assert.equal(triggers().length, 1);
    assert.equal(narrow.search.hasAttribute('hidden'), true);
  });

  test('opens over the row, focuses the input and closes on Escape', () => {
    const { search } = mount(60);
    const trigger = triggers()[0]!;
    user.click(trigger);
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(search.hasAttribute('hidden'), false);
    const input = search.querySelector('input')!;
    assert.equal(document.activeElement?.localName, 'input');
    user.keyDown(input, 'a');
    user.keyDown(input, 'Escape', { isComposing: true });
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(user.keyDown(input, 'Escape'), false);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(search.hasAttribute('hidden'), true);
    assert.equal(document.activeElement?.localName, 'button');
  });

  test('shows its state on the row and only then takes the focus', () => {
    mount(200, 'rose');
    assert.notEqual(document.activeElement?.localName, 'input');
    cleanup();
    const { search } = mount(60);
    const trigger = triggers()[0]!;
    assert.equal(trigger.hasAttribute('data-filtered'), false);
    assert.equal(trigger.hasAttribute('tabindex'), false);
    assert.equal(search.hasAttribute('data-overlay'), false);
    user.click(trigger);
    assert.equal(trigger.getAttribute('tabindex'), '-1');
    assert.equal(search.getAttribute('data-overlay'), 'true');
    assert.equal(
      search.querySelector('input')!.getAttribute('spellcheck'),
      'false'
    );
  });

  test('opening and closing never scrolls the page', () => {
    const scrolls: unknown[] = [];
    const { search } = mount(60);
    const trigger = triggers()[0]!;
    const input = search.querySelector('input')!;
    for (const node of [trigger, input]) {
      const target = node as unknown as HTMLElement;
      const focus = target.focus.bind(target);
      target.focus = (options?: FocusOptions) => {
        scrolls.push(options?.preventScroll);
        focus(options);
      };
    }
    user.click(trigger);
    user.keyDown(input, 'Escape');
    assert.deepEqual(scrolls, [true, true]);
  });

  test('keeps Escape to itself only while it covers the row', () => {
    let page = 0;
    const listen = () => void page++;
    document.addEventListener('keydown', listen);
    const { search } = mount(60);
    user.click(triggers()[0]!);
    user.keyDown(search.querySelector('input')!, 'Escape');
    assert.equal(page, 0);
    cleanup();
    const wide = mount(200);
    user.keyDown(wide.search.querySelector('input')!, 'Escape');
    assert.equal(page, 1);
    document.removeEventListener('keydown', listen);
  });

  test('closes when the focus leaves it, not when it moves inside', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    const { search } = mount(60, 'rose');
    const trigger = triggers()[0]!;
    assert.equal(trigger.getAttribute('data-filtered'), 'true');
    user.click(trigger);
    const clear = button('Clear search pieces') as unknown as HTMLElement;
    actSync(() => clear.focus());
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    user.click(clear);
    assert.equal(document.activeElement, search.querySelector('input'));
    actSync(() => outside.focus());
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    outside.remove();
  });

  test('says that a hidden filter is applied and clears it', () => {
    const { changes } = mount(60, 'rose');
    assert.equal(
      triggers()[0]!.getAttribute('aria-label'),
      'Search pieces, filter applied'
    );
    user.click(triggers()[0]!);
    user.click(button('Clear search pieces'));
    assert.deepEqual(changes, ['']);
  });
});
