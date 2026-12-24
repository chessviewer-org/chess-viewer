import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h, useRef } from 'react';

import { getRouteSeo } from '@/config/seo/seoRoutes';
import { useFocusTrap } from '@/lib/hooks/useDOM';
import { PasswordStrengthMeter } from '@/views/auth/components/PasswordStrengthMeter';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

describe('focus trap', () => {
  function Trap({ active, names }: { active: boolean; names: string[] }) {
    const ref = useRef<HTMLDivElement>(null);
    useFocusTrap(ref, active);
    return h(
      'div',
      { ref, tabIndex: -1, 'data-trap': '' },
      names.map((name) => h('button', { key: name }, name))
    );
  }
  const trap = () => document.querySelector<HTMLElement>('[data-trap]')!;
  const focused = () => document.activeElement?.textContent;
  const tab = (shiftKey = false) => user.keyDown(trap(), 'Tab', { shiftKey });

  test('goes round in both directions and returns the focus', () => {
    const opener = document.createElement('button');
    opener.textContent = 'opener';
    document.body.appendChild(opener);
    opener.focus();
    const names = ['first', 'middle', 'last'];
    const view = render(h(Trap, { active: true, names }));
    assert.equal(focused(), 'first');
    assert.equal(tab(), true);
    assert.equal(user.keyDown(trap(), 'a'), true);
    assert.equal(tab(true), false);
    assert.equal(focused(), 'last');
    assert.equal(tab(true), true);
    assert.equal(tab(), false);
    assert.equal(focused(), 'first');
    opener.focus();
    assert.equal(tab(true), false);
    assert.equal(focused(), 'last');
    view.rerender(h(Trap, { active: false, names }));
    assert.equal(focused(), 'opener');
    assert.equal(tab(true), true);
  });

  test('holds the focus itself when there is nothing inside', () => {
    render(h(Trap, { active: true, names: [] }));
    assert.equal(document.activeElement === trap(), true);
    assert.equal(tab(), false);
  });
});

describe('password strength', () => {
  const RULES = [
    'At least 8 characters',
    'Uppercase letter (A–Z)',
    'Number (0–9)',
    'Special character (!@#…)'
  ];

  test('names the level and what is missing', () => {
    const cases: Array<[string, number, string, number[]]> = [
      ['ab', 0, '', [0, 1, 2, 3]],
      ['abcdefgh', 1, 'Weak', [1, 2, 3]],
      ['Abcdefgh', 2, 'Fair', [2, 3]],
      ['Abcdefg1', 3, 'Good', [3]],
      ['Abcdef1!', 4, 'Strong', []],
      ['Abcde1!', 3, 'Good', [0]]
    ];
    for (const [value, score, level, missing] of cases) {
      const { container } = render(h(PasswordStrengthMeter, { value }));
      const meter = screen.getByRole('meter', { name: 'Password strength' });
      assert.equal(meter.getAttribute('aria-valuenow'), String(score));
      const list = missing.map((index) => RULES[index]).join(' · ');
      assert.equal(
        container.textContent,
        level + (list && `Missing: ${list}`),
        value
      );
      cleanup();
    }
  });

  test('stays away until something is typed', () => {
    const { container } = render(h(PasswordStrengthMeter, { value: '' }));
    assert.equal(container.textContent, '');
    assert.equal(screen.queryByRole('meter') === null, true);
  });
});

describe('page descriptions', () => {
  test('an unknown address is described as missing and kept from search', () => {
    assert.deepEqual(getRouteSeo('/nowhere'), {
      name: 'Page Not Found',
      description: 'The requested ChessViewer page could not be found.',
      noindex: true
    });
    assert.equal(getRouteSeo('/latex').name, 'LaTeX Chess Diagram Generator');
  });
});
