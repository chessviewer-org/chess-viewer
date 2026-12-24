import { type ComponentChild, render as renderTree } from 'preact';
import type { ReactNode } from 'react';

import { actSync } from '@tests/support/dom';

import { testDocument } from './document';
import { type TestElement } from './element';
import { TestKeyboardEvent } from './keyboardEvent';
import { mediaFeatures, resizeObservers } from './layout';

function fire(
  target: TestElement,
  type: string,
  init: Record<string, unknown> = {}
) {
  const event = new (type.startsWith('key') ? TestKeyboardEvent : Event)(type, {
    bubbles: true,
    cancelable: true
  });
  for (const [key, value] of Object.entries(init))
    Object.defineProperty(event, key, { value, configurable: true });
  let result = true;
  actSync(() => {
    result = target.dispatchEvent(event);
  });
  return result;
}

type Target = TestElement | Element;

export function element(target: Target) {
  return target as TestElement;
}

export const user = {
  click(input: Target) {
    const target = element(input);
    if (target.disabled) return;
    const toggles =
      target.localName === 'input' &&
      ['checkbox', 'radio'].includes(target.getAttribute('type') ?? '');
    if (toggles)
      target.checked =
        target.getAttribute('type') === 'radio' || !target.checked;
    const proceed = fire(target, 'click', { button: 0 });
    if (toggles && proceed) {
      fire(target, 'input');
      fire(target, 'change');
    }
    const form = target.closest('form');
    if (
      proceed &&
      form &&
      target.localName === 'button' &&
      target.getAttribute('type') !== 'button'
    )
      fire(form, 'submit');
  },
  type(input: Target, text: string) {
    const target = element(input);
    target.focus();
    target.value = text;
    fire(target, 'input', { data: text });
    fire(target, 'change');
  },
  upload(input: Target, files: File[]) {
    const target = element(input);
    Object.defineProperty(target, 'files', {
      configurable: true,
      value: Object.assign([...files], {
        item: (index: number) => files[index] ?? null
      })
    });
    fire(target, 'input');
    fire(target, 'change');
  },
  hover(input: Target) {
    actSync(() => {
      element(input).dispatchEvent(new Event('mouseenter'));
    });
  },
  pointer(
    input: Target,
    type: 'pointerdown' | 'pointermove' | 'pointerup',
    clientX: number,
    clientY: number
  ) {
    return fire(element(input), type, {
      clientX,
      clientY,
      pointerId: 1,
      pointerType: 'mouse'
    });
  },
  keyDown(input: Target, key: string, init: Record<string, unknown> = {}) {
    const target = element(input);
    return fire(target, 'keydown', { key, code: '', ...init });
  }
};

const mounted = new Set<TestElement>();

export function render(tree: ReactNode) {
  const container = testDocument.createElement('div');
  testDocument.body.appendChild(container);
  mounted.add(container);
  const root = container as unknown as Element;
  actSync(() => {
    renderTree(tree as ComponentChild, root);
  });
  return {
    container,
    rerender(next: ReactNode) {
      actSync(() => {
        renderTree(next as ComponentChild, root);
      });
    },
    unmount() {
      actSync(() => {
        renderTree(null, root);
      });
      container.remove();
      mounted.delete(container);
    }
  };
}

export function cleanup() {
  for (const container of mounted) {
    actSync(() => {
      renderTree(null, container);
    });
    container.remove();
  }
  mounted.clear();
  mediaFeatures.clear();
  resizeObservers.clear();
  testDocument.activeElement = testDocument.body;
}
