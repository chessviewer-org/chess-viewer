import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, createRef } from 'react';

import { ChevronDown, ChevronRight, Cpu } from '@/assets/icons';
import { CompositionLegend } from '@/modules/fairy/CompositionLegend';
import { KeywordTextMode } from '@/modules/fairy/KeywordTextMode';
import { Listbox } from '@/modules/fairy/Listbox';
import { SymbolPages } from '@/modules/fairy/SymbolPalette/SymbolPages';
import { CalendarGrid } from '@/ui/DatePicker/CalendarGrid';
import { TextField } from '@/ui/form/Fields';
import { PageTabs } from '@/ui/layout/Sidebar/PageTabs';

import {
  cleanup,
  layout,
  render,
  screen,
  user
} from '@tests/support/domEnvironment';
import { restoreStubs, stubProperty } from '@tests/support/globals';

afterEach(() => {
  cleanup();
  restoreStubs();
});

const noop = () => {};

test('text fields stop at their limit', () => {
  const limit = (props: object) => {
    render(
      h(TextField, { label: 'Name', value: '', onChange: noop, ...props })
    );
    const field = screen.getByLabelText('Name');
    const result = [
      field.getAttribute('maxlength'),
      field.getAttribute('rows')
    ];
    cleanup();
    return result;
  };
  assert.deepEqual(limit({}), ['500', null]);
  assert.deepEqual(limit({ multiline: true }), ['500', '3']);
  assert.deepEqual(limit({ multiline: true, maxLength: 9, rows: 2 }), [
    '9',
    '2'
  ]);
});

test('keywords can be written as text up to four thousand characters', () => {
  const written: string[] = [];
  let done = 0;
  render(
    h(KeywordTextMode, {
      id: 'words',
      noun: 'condition',
      value: 'Circe',
      rows: 4,
      invalid: undefined,
      describedBy: undefined,
      inputRef: undefined,
      onChange: (value) => void written.push(value),
      onDone: () => void done++
    })
  );
  const field = document.querySelector('textarea')!;
  assert.equal(field.getAttribute('maxlength'), '4000');
  user.type(field, 'Madrasi');
  user.click(
    screen.getByRole('button', { name: 'Done editing conditions as text' })
  );
  assert.deepEqual([written.at(-1), done], ['Madrasi', 1]);
});

test('a collapsed group of tabs points aside and an open one down', () => {
  const shape = (Icon: typeof Cpu) => {
    const { container, unmount } = render(h(Icon, null));
    const markup = container.querySelector('svg')!.innerHTML;
    unmount();
    return markup;
  };
  const [down, aside] = [shape(ChevronDown), shape(ChevronRight)];
  render(
    h(PageTabs, {
      groups: [
        {
          label: 'More',
          isCollapsible: true,
          items: [{ id: 'one', label: 'one', icon: Cpu }]
        }
      ],
      activeId: 'one',
      onSelect: noop
    })
  );
  const toggle = screen.getByRole('button', { name: 'More' });
  const chevron = () => toggle.querySelector('.groupChevron')!.innerHTML;
  const items = () =>
    document.querySelector('.groupItemsCollapsible')!.classList;
  assert.equal(chevron(), down);
  assert.equal(items().contains('groupItemsCollapsed'), false);
  user.click(toggle);
  assert.equal(chevron(), aside);
  assert.equal(items().contains('groupItemsCollapsed'), true);
});

test('a long month gets a sixth week and no seventh', () => {
  const weeks = (firstDay: number, daysInMonth: number) => {
    render(
      h(CalendarGrid, {
        gridRef: createRef<HTMLDivElement>(),
        labelId: 'month',
        year: 2026,
        month: 7,
        firstDay,
        daysInMonth,
        focusedDay: 1,
        selected: null,
        onSelect: noop,
        onKeyDown: noop
      })
    );
    const count = document.querySelectorAll('[role="row"]').length;
    assert.equal(screen.getByRole('grid').getAttribute('tabindex'), '-1');
    assert.deepEqual(
      screen
        .getAllByRole('gridcell')
        .map((day) => Number(day.getAttribute('tabindex'))),
      Array.from({ length: daysInMonth }, (_, day) => (day === 0 ? 0 : -1))
    );
    cleanup();
    return count;
  };
  assert.deepEqual([weeks(6, 31), weeks(5, 30), weeks(0, 28)], [6, 5, 4]);
});

describe('a list of suggestions', () => {
  const list = (active: number, highlight = 'et') =>
    h(Listbox, {
      id: 'list',
      label: 'Words',
      options: ['Alpha', 'Beta'].map((value) => ({ value, label: value })),
      active,
      highlight,
      empty: 'Nothing',
      onActive: noop,
      onPick: noop
    });

  test('keeps the active option in sight', (t) => {
    const shown: unknown[] = [];
    t.mock.method(
      HTMLElement.prototype,
      'scrollIntoView',
      function (this: HTMLElement, options: unknown) {
        shown.push([this.id, options]);
      }
    );
    const { rerender } = render(list(0));
    rerender(list(1));
    assert.deepEqual(shown, [
      ['list-0', { block: 'nearest' }],
      ['list-1', { block: 'nearest' }]
    ]);
    const names = () =>
      screen.getAllByRole('option').map((option) => option.textContent);
    const marks = () =>
      [...document.querySelectorAll('mark')].map((mark) => mark.textContent);
    assert.deepEqual([names(), marks()], [['Alpha', 'Beta'], ['et']]);
    rerender(list(1, 'al'));
    assert.deepEqual([names(), marks()], [['Alpha', 'Beta'], ['Al']]);
    rerender(list(1, ''));
    assert.deepEqual([names(), marks()], [['Alpha', 'Beta'], []]);
  });

  test('opens where there is room and stays out of the Tab order', () => {
    stubProperty(document.documentElement, 'clientHeight', 1000 as never);
    const { container } = render(list(0));
    const box = screen.getByRole('listbox');
    assert.equal(box.getAttribute('data-side'), 'below');
    layout(container, {
      top: 900,
      left: 0,
      width: 100,
      height: 30
    });
    window.dispatchEvent(new Event('resize'));
    assert.equal(box.getAttribute('data-side'), 'above');
    assert.deepEqual(
      [box, ...screen.getAllByRole('option')].map((part) =>
        part.getAttribute('tabindex')
      ),
      ['-1', '-1', '-1']
    );
  });
});

describe('the pages of fairy symbols', () => {
  const show = (page: number) => {
    const turned: string[] = [];
    const turn = (name: string) => () => void turned.push(name);
    render(
      h(SymbolPages, {
        id: 'p',
        hidden: false,
        pager: {
          page,
          pageCount: 2,
          goTo: noop,
          next: turn('next'),
          prev: turn('prev'),
          swipeHandlers: {}
        } as never,
        groups: ['A', 'B', 'C', 'D', 'E'].map((label) => ({
          label,
          entries: []
        })),
        markerControls: 'markers',
        error: null,
        pieceImages: {}
      })
    );
    return turned;
  };
  const toolbar = () => screen.getByRole('toolbar');

  test('turn with the arrow keys and keep the focus', () => {
    const turned = show(0);
    assert.equal(user.keyDown(toolbar(), 'ArrowRight'), false);
    assert.equal(document.activeElement === (toolbar() as unknown), true);
    assert.equal(user.keyDown(toolbar(), 'ArrowLeft'), false);
    assert.equal(user.keyDown(toolbar(), 'ArrowUp'), true);
    for (const held of ['altKey', 'ctrlKey', 'metaKey'])
      assert.equal(
        user.keyDown(toolbar(), 'ArrowRight', { [held]: true }),
        true
      );
    assert.deepEqual(turned, ['next', 'prev']);
    assert.equal(toolbar().getAttribute('tabindex'), '0');
  });

  test('show two groups each and the markers on the second', () => {
    const groups = () =>
      screen
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label'));
    const markers = () => document.body.textContent.includes('markers');
    show(0);
    assert.deepEqual([groups(), markers()], [['A', 'B'], false]);
    cleanup();
    show(1);
    assert.deepEqual([groups(), markers()], [['C', 'D'], true]);
    assert.equal(document.querySelector('[role="alert"]') === null, true);
  });
});

describe('the summary of a fairy problem', () => {
  const summary = (lines: string[], pieceImages = {}) => {
    render(
      h(CompositionLegend, {
        fen: ['BeginProblem', 'Stipulation h#2', ...lines, 'EndProblem'].join(
          '\n'
        ),
        pieceImages
      })
    );
    const result = {
      text: document.querySelector('summary')!.textContent,
      lists: [...document.querySelectorAll('ul')].map((list) => list.className),
      images: [...document.querySelectorAll('img')].map((image) =>
        ['src', 'width', 'height'].map((name) => image.getAttribute(name))
      )
    };
    cleanup();
    return result;
  };

  test('counts only what is there', () => {
    const twins = summary(['Pieces White Ke1 Black Ke8', 'Twin Move e1 e2']);
    assert.match(twins.text, /^Twins \(\d\)$/);
    assert.deepEqual([twins.lists, twins.images], [['twins'], []]);
    const fairy = ['Pieces White Ke1 Gb2 Black Ke8'];
    assert.deepEqual(summary(fairy), {
      text: 'Fairy pieces (1)',
      lists: ['pieces'],
      images: []
    });
    const everyImage = new Proxy({}, { get: () => ({ src: '/g.svg' }) });
    assert.deepEqual(summary(fairy, everyImage).images, [
      ['/g.svg', '20', '20']
    ]);
  });
});
