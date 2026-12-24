import assert from 'node:assert/strict';
import { afterEach, describe, mock, test } from 'node:test';
import { createElement as h } from 'react';

import { AnnotateSubmenu } from '@/modules/analysis/tree/view/AnnotateSubmenu';
import {
  MENU_EDGE,
  MENU_GAP
} from '@/modules/analysis/tree/view/hooks/useMoveMenuPosition';

import { actSync } from '@tests/support/dom';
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

describe('move annotation submenu', () => {
  function mount(current: '!' | undefined, menuLeft = 10) {
    const chosen: unknown[] = [];
    const { container } = render(
      h(
        'div',
        { role: 'menu', 'aria-label': 'Move' },
        h(AnnotateSubmenu, {
          current,
          disabled: false,
          onSelect: (annotation: unknown) => chosen.push(annotation)
        })
      )
    );
    layout(container.querySelector('[role="menu"]')!, {
      top: 0,
      left: menuLeft,
      width: 100,
      height: 200
    });
    const trigger = screen.getByRole('menuitem', { name: /Annotation/ });
    return { chosen, trigger };
  }
  const submenu = () => screen.queryByRole('menu', { name: 'Annotation' });
  const isOpen = () => submenu() !== null;
  const focusedText = () => document.activeElement!.textContent;

  test('ArrowRight opens it with focus inside, ArrowLeft and Escape return', () => {
    const { trigger } = mount('!');
    assert.equal(user.keyDown(trigger, 'a'), true);
    assert.equal(isOpen(), false);
    for (const key of ['ArrowLeft', 'Escape']) {
      assert.equal(user.keyDown(trigger, 'ArrowRight'), false);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true');
      assert.match(
        document.activeElement!.getAttribute('role')!,
        /^menuitemradio$/
      );
      assert.equal(user.keyDown(document.activeElement!, key), false);
      assert.equal(isOpen(), false);
      assert.match(focusedText(), /^Annotation/);
    }
  });

  test('keys stay inside the menus and leaving closes the choices', () => {
    const outer: string[] = [];
    const { trigger } = mount(undefined);
    trigger.closest('[role="menu"]')!.addEventListener('keydown', (event) => {
      outer.push((event as KeyboardEvent).key);
    });
    user.keyDown(trigger, 'ArrowRight');
    trigger.focus();
    user.keyDown(trigger, 'ArrowRight');
    assert.match(focusedText(), /^\W/);
    user.keyDown(document.activeElement!, 'ArrowDown');
    user.keyDown(document.activeElement!, 'Tab');
    assert.deepEqual(outer, ['Tab']);
    actSync(() => (document.activeElement as HTMLElement).blur());
    assert.equal(isOpen(), false);
  });

  test('arrows walk the choices', () => {
    const { trigger } = mount('!');
    user.click(trigger);
    const start = document.activeElement!.textContent;
    assert.equal(user.keyDown(document.activeElement!, 'ArrowDown'), false);
    assert.notEqual(document.activeElement!.textContent, start);
    assert.equal(user.keyDown(document.activeElement!, 'ArrowUp'), false);
    assert.equal(document.activeElement!.textContent, start);
    assert.equal(user.keyDown(document.activeElement!, 'Tab'), true);
  });

  test('marks the current choice, changes it and clears it', () => {
    const { trigger, chosen } = mount('!');
    user.click(trigger);
    const choices = screen.getAllByRole('menuitemradio');
    const checked = choices.filter(
      (choice) => choice.getAttribute('aria-checked') === 'true'
    );
    assert.equal(checked.length, 1);
    assert.match(checked[0]!.textContent, /^!/);
    assert.deepEqual(
      choices.map((choice) => choice.querySelectorAll('svg').length),
      choices.map((choice) => (choice === checked[0] ? 1 : 0))
    );
    user.click(
      choices.find(({ textContent }) => textContent.startsWith('??'))!
    );
    user.click(screen.getByRole('menuitem', { name: 'Clear annotation' }));
    assert.deepEqual(chosen, ['??', undefined]);
    cleanup();
    user.click(mount(undefined).trigger);
    assert.equal(
      screen.getByRole('menuitem', { name: 'Clear annotation' }).disabled,
      true
    );
  });

  test('opens beside the menu, on the side with room, or inside it', () => {
    const place = (viewport: number, menuLeft: number) => {
      stubProperty(document.documentElement, 'clientWidth', viewport);
      stubProperty(document.documentElement, 'clientHeight', 600);
      const { trigger } = mount(undefined, menuLeft);
      user.click(trigger);
      const { style } = submenu()!;
      const placed = [
        submenu()!.hasAttribute('data-inline'),
        style.getPropertyValue('left'),
        style.getPropertyValue('top')
      ];
      cleanup();
      return placed;
    };
    assert.deepEqual(place(800, 10), [
      false,
      `${110 + MENU_GAP}px`,
      `${MENU_EDGE}px`
    ]);
    assert.deepEqual(place(300, 200), [
      false,
      `${200 - MENU_GAP}px`,
      `${MENU_EDGE}px`
    ]);
    assert.equal(place(20, 0)[0], true);
    const edge = 110 + MENU_GAP + MENU_EDGE;
    assert.equal(place(edge, 10)[1], `${110 + MENU_GAP}px`);
    assert.equal(place(edge - 1, 10)[0], true);
  });

  test('starts at its row and stays inside the screen', () => {
    const topAt = (rowTop: number) => {
      stubProperty(document.documentElement, 'clientWidth', 800);
      stubProperty(document.documentElement, 'clientHeight', 600);
      const { trigger } = mount(undefined);
      layout(trigger, { top: rowTop, left: 10, width: 100, height: 20 });
      user.click(trigger);
      const top = submenu()!.style.getPropertyValue('top');
      cleanup();
      return top;
    };
    assert.equal(topAt(120), '120px');
    assert.equal(topAt(599), `${600 - MENU_EDGE}px`);
  });

  test('needs room for its own size on either side', () => {
    const place = (viewport: number, menuLeft: number, rowTop: number) => {
      stubProperty(document.documentElement, 'clientWidth', viewport);
      stubProperty(document.documentElement, 'clientHeight', 600);
      const { trigger } = mount(undefined, menuLeft);
      layout(trigger, { top: rowTop, left: menuLeft, width: 100, height: 20 });
      const prototype = Object.getPrototypeOf(trigger) as HTMLElement;
      const measure = prototype.getBoundingClientRect;
      const size = { width: 80, height: 50 } as DOMRect;
      stubProperty(
        prototype,
        'getBoundingClientRect',
        function (this: HTMLElement) {
          return this.getAttribute('aria-label') === 'Annotation'
            ? size
            : measure.call(this);
        }
      );
      user.click(trigger);
      const { style } = submenu()!;
      const inline = submenu()!.hasAttribute('data-inline');
      const focused = document.activeElement?.getAttribute('role');
      const placed = inline
        ? 'inline'
        : ['left', 'top'].map((side) => style.getPropertyValue(side));
      cleanup();
      restoreStubs();
      assert.equal(focused, 'menuitemradio');
      return placed;
    };
    const right = 100 + MENU_GAP + 80 + MENU_EDGE;
    assert.deepEqual(place(right, 0, 20), [`${100 + MENU_GAP}px`, '20px']);
    assert.equal(place(right - 1, 0, 20), 'inline');
    const left = MENU_EDGE + 80 + MENU_GAP;
    assert.deepEqual(place(left + 101, left, 20), [`${MENU_EDGE}px`, '20px']);
    assert.equal(place(left + 100, left - 1, 20), 'inline');
    assert.deepEqual(place(800, 0, 560), [
      `${100 + MENU_GAP}px`,
      `${600 - 50 - MENU_EDGE}px`
    ]);
  });

  test('gives the focus back without scrolling', () => {
    const { trigger } = mount(undefined);
    const focus = mock.method(trigger, 'focus');
    user.keyDown(trigger, 'ArrowRight');
    user.keyDown(document.activeElement!, 'Escape');
    assert.deepEqual(
      focus.mock.calls.map((call) => call.arguments),
      [[{ preventScroll: true }]]
    );
    assert.equal(trigger.querySelectorAll('span').length, 1);
    cleanup();
    assert.equal(mount('!').trigger.querySelectorAll('span').length, 2);
  });

  test('scrolling the page closes it, scrolling inside does not', () => {
    stubProperty(document.documentElement, 'clientWidth', 800);
    stubProperty(document.documentElement, 'clientHeight', 600);
    const scrollOn = (target: Element) => {
      const event = new Event('scroll');
      Object.defineProperty(event, 'target', { value: target });
      actSync(() => window.dispatchEvent(event));
    };
    const { trigger } = mount(undefined);
    user.click(trigger);
    scrollOn(submenu()!.querySelector('button') as unknown as Element);
    assert.equal(isOpen(), true);
    scrollOn(document.body);
    assert.equal(isOpen(), false);
    assert.match(focusedText(), /^Annotation/);
  });
});
