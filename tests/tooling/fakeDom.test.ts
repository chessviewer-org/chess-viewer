import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { serialize } from 'node:v8';
import { createElement as h } from 'react';

import { render } from '@tests/support/domEnvironment';

function connectedButton() {
  const button = document.createElement('button');
  button.setAttribute('aria-label', 'Copy position 1');
  button.appendChild(document.createElement('span'));
  button.addEventListener('click', () => {});
  document.body.appendChild(button);
  return button;
}

describe('fake DOM nodes in failure reports', () => {
  test('expose only their own scalar fields to enumeration', () => {
    assert.deepEqual(Object.keys(connectedButton()), [
      'nodeType',
      'localName',
      'namespaceURI',
      'currentValue',
      'checked'
    ]);
  });

  test('serialize without pulling in the document they belong to', () => {
    const report = serialize({ actual: connectedButton(), expected: null });
    assert.ok(report.length < 200, `${report.length} bytes`);
  });

  test('selectors are matched exactly or refused', () => {
    const { container } = render(
      h(
        'div',
        null,
        h('button', { id: 'a', className: 'x y', title: 'Twin a' }),
        h('button', { id: 'b', disabled: true, title: 'My Twin' }),
        h('input', { id: 'c', className: 'x', tabIndex: -1 })
      )
    );
    const cases: Array<[string, string[]]> = [
      ['button', ['a', 'b']],
      ['.x.y, #c', ['a', 'c']],
      ['[title]', ['a', 'b']],
      ['[title="Twin a"]', ['a']],
      ['[title^="Twin"]', ['a']],
      ['[title$="Twin"]', ['b']],
      ['[title*="Twin"]', ['a', 'b']],
      ['[title^=""]', []],
      ['button:not([disabled])', ['a']],
      ['button:not(:disabled)', ['a']],
      ['input:not([tabindex="-1"]), button:disabled', ['b']],
      ['div > .x', ['a', 'c']]
    ];
    for (const [selector, ids] of cases)
      assert.deepEqual(
        container.querySelectorAll(selector).map(({ id }) => id),
        ids,
        selector
      );
    for (const selector of ['button:hover', '[title~="Twin"]', 'a + b'])
      assert.throws(
        () => container.querySelectorAll(selector),
        /^Error: Unsupported selector: /,
        selector
      );
  });

  test('events go down to the target and back up, once per listener', () => {
    const { container } = render(h('div', null, h('button', null)));
    const outer = container.querySelector('div')!;
    const button = container.querySelector('button')!;
    const seen: string[] = [];
    const note = (name: string) => () => void seen.push(name);
    const down = note('outer down');
    outer.addEventListener('ping', note('outer up'));
    outer.addEventListener('ping', down, true);
    outer.addEventListener('ping', down, { capture: true });
    button.addEventListener('ping', note('button up'));
    button.addEventListener('ping', note('button down'), true);
    const send = (init: EventInit) => {
      seen.length = 0;
      button.dispatchEvent(new Event('ping', init));
      return seen;
    };
    assert.deepEqual(send({ bubbles: true }), [
      'outer down',
      'button down',
      'button up',
      'outer up'
    ]);
    assert.deepEqual(send({}), ['outer down', 'button down', 'button up']);
    outer.removeEventListener('ping', down);
    assert.equal(send({})[0], 'outer down');
    outer.removeEventListener('ping', down, true);
    assert.equal(send({})[0], 'button down');
    outer.addEventListener('ping', (event) => event.stopPropagation(), true);
    assert.deepEqual(send({ bubbles: true }), []);
  });
});
