import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { Cpu } from '@/assets/icons';
import { Section } from '@/ui/form/Section';
import { PageTabs } from '@/ui/layout/Sidebar/PageTabs';
import { NotificationContainer } from '@/ui/NotificationContainer';
import { getSlots } from '@/ui/Pagination/getSlots';
import { StatusPage } from '@/ui/StatusPage';
import { Switch } from '@/ui/Switch';
import { PlaybackControls } from '@/views/advancedFen/components/PlaybackControls';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

const noop = () => {};

test('the page dots keep both ends and the current page in reach', () => {
  const slots = (page: number, count: number) =>
    getSlots(page, count)
      .map((slot) =>
        slot.kind === 'dot'
          ? slot.tone === 'active'
            ? `[${slot.page}]`
            : `${slot.page}`
          : slot.side
      )
      .join(' ');
  assert.equal(slots(1, 4), '0 [1] 2 3');
  assert.equal(slots(0, 5), '[0] 1 end 3 4');
  assert.equal(slots(1, 7), '0 [1] end 5 6');
  assert.equal(slots(2, 7), '0 1 start [2] end 5 6');
  assert.equal(slots(4, 7), '0 1 start [4] end 5 6');
  assert.equal(slots(5, 7), '0 1 start [5] 6');
  assert.equal(slots(6, 7), '0 1 start 5 [6]');
});

test('only the newest message is shown, with a bar for the time it has', () => {
  const show = (notifications: object[]) => {
    const removed: number[] = [];
    render(
      h(NotificationContainer, {
        notifications: notifications as never,
        onRemove: (id) => void removed.push(id)
      })
    );
    return removed;
  };
  const bar = () => document.querySelector<HTMLElement>('.progress');
  show([]);
  assert.equal(screen.queryByRole('alert') === null, true);
  cleanup();
  const removed = show([
    { id: 1, type: 'info', message: 'old' },
    { id: 2, type: 'warning', message: 'new', duration: 1 }
  ]);
  assert.equal(screen.getByRole('alert').textContent, 'Warningnew');
  assert.equal(bar()!.style.getPropertyValue('--toast-duration'), '1ms');
  user.click(screen.getByRole('button'));
  assert.deepEqual(removed, [2]);
  cleanup();
  show([{ id: 3, type: 'error', message: 'stays' }]);
  assert.equal(bar() === null, true);
});

test('a switch asks for the other state and looks like its own', () => {
  const asked: boolean[] = [];
  const show = (checked: boolean, disabled: boolean) => {
    render(
      h(Switch, {
        checked,
        disabled,
        label: 'Rules',
        onChange: (next) => void asked.push(next)
      })
    );
    const control = screen.getByRole('switch', { name: 'Rules' });
    user.click(control);
    const looks = [
      control.classList.contains('switchButtonChecked'),
      document.querySelector('.switchThumbChecked') !== null,
      document.querySelector('.switchContainerDisabled') !== null
    ];
    cleanup();
    return looks;
  };
  assert.deepEqual(show(true, false), [true, true, false]);
  assert.deepEqual(show(false, true), [false, false, true]);
  assert.deepEqual(show(false, false), [false, false, false]);
  assert.deepEqual(asked, [false, true]);
});

test('sections and status pages draw only the parts they are given', () => {
  const parts = (props: object) => {
    render(h(Section, { title: 'T', children: 'body', ...props }));
    const text = document.body.textContent;
    const shown = ['.icon', '.hint', '.actions'].map(
      (part) => document.querySelector(part) !== null
    );
    cleanup();
    return [text, ...shown];
  };
  assert.deepEqual(parts({}), ['Tbody', false, false, false]);
  assert.deepEqual(parts({ icon: 'I', description: 'D', actions: 'A' }), [
    'ITDAbody',
    true,
    true,
    true
  ]);
  const fullscreen = (props: object) => {
    render(
      h(StatusPage, {
        code: '404',
        title: 'Lost',
        lead: 'x',
        children: null,
        ...props
      })
    );
    const found = document.querySelector('.fullscreen') !== null;
    cleanup();
    return found;
  };
  assert.deepEqual(
    [fullscreen({}), fullscreen({ fullscreen: true })],
    [false, true]
  );
});

describe('the tabs of a page', () => {
  const tab = (id: string) => ({ id, label: id, icon: Cpu });
  const groups = [
    { label: 'Main', items: [tab('one')] },
    { label: 'More', isCollapsible: true, items: [tab('two'), tab('three')] },
    { label: 'Rest', isCollapsible: true, items: [tab('four')] }
  ];
  const show = (activeId: string) =>
    render(h(PageTabs, { groups, activeId, onSelect: noop }));
  const expanded = () =>
    ['More', 'Rest'].map((name) =>
      screen.getByRole('button', { name }).getAttribute('aria-expanded')
    );

  test('open the group of the active tab and name it when it is closed', () => {
    show('three');
    assert.deepEqual(expanded(), ['true', 'false']);
    const more = screen.getByRole('button', { name: 'More' });
    assert.equal(more.classList.contains('groupToggleActive'), false);
    user.click(more);
    assert.deepEqual(expanded(), ['false', 'false']);
    assert.equal(more.classList.contains('groupToggleActive'), true);
    assert.equal(
      screen
        .getByRole('button', { name: 'Rest' })
        .classList.contains('groupToggleActive'),
      false
    );
  });

  test('leave one stop for the Tab key', () => {
    show('one');
    assert.deepEqual(
      [...document.querySelectorAll('[role="tab"]')].map((item) => [
        item.getAttribute('tabindex'),
        item.classList.contains('tabBtnActive'),
        item.classList.contains('tabBtnCollapsible'),
        item.querySelector('.tabIndicatorActive') !== null
      ]),
      [
        ['0', true, false, true],
        ['-1', false, true, false],
        ['-1', false, true, false],
        ['-1', false, true, false]
      ]
    );
    assert.equal(document.querySelectorAll('.groupContainerFirst').length, 1);
    assert.equal(document.querySelectorAll('.groupContainer').length, 2);
  });
});

test('playback shows its state and cannot step through one position', () => {
  const show = (props: object) => {
    render(
      h(PlaybackControls, {
        isPlaying: false,
        interval: 3,
        showIntervalMenu: true,
        intervalOptions: [1, 3],
        currentIndex: 0,
        totalCount: 2,
        onTogglePlay: noop,
        onSetInterval: noop,
        onToggleIntervalMenu: noop,
        onPrevious: noop,
        onNext: noop,
        ...props
      })
    );
    const steps = ['Previous', 'Next'].map(
      (name) => screen.getByRole('button', { name }).disabled
    );
    const icon =
      document.querySelector('.playIcon')?.getAttribute('stroke-width') ?? null;
    const checked = [
      ...document.querySelectorAll('[role="menuitemradio"]')
    ].map((item) => item.getAttribute('aria-checked'));
    const counter = document.querySelector('.counter')!.textContent;
    cleanup();
    return { steps, icon, checked, counter };
  };
  assert.deepEqual(show({}), {
    steps: [false, false],
    icon: null,
    checked: ['false', 'true'],
    counter: '1 / 2'
  });
  const playing = show({ isPlaying: true, totalCount: 1 });
  assert.equal(playing.icon, '3');
  assert.deepEqual(playing.steps, [true, true]);
});
