import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { serialize } from 'node:v8';

import '@tests/support/domEnvironment';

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
});
