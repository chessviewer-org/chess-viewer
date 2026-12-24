import { resolveObjectURL } from 'node:buffer';
import { inspect } from 'node:util';

import { EVENT_PROPERTIES, HTML_NAMESPACE } from './constants';
import { type TestDocument } from './document';
import { emptyRect, layoutRects } from './layout';
import { cloneTree, innerMarkup } from './markup';
import { hidden, TestNode, TestStyle } from './node';
import { matchesChain, selectorGroups } from './selectors';
import { downloads } from './state';

const ELEMENT_FIELDS: PropertyDescriptorMap = {
  ...hidden(['attributes', 'style', 'dataset', 'classList', 'parsedMarkup']),
  ...Object.fromEntries(
    EVENT_PROPERTIES.map((name) => [name, { value: null, writable: true }])
  )
};

export class TestElement extends TestNode {
  readonly attributes = new Map<string, string>();
  readonly style = new TestStyle();
  private currentValue = '';

  get value() {
    return this.currentValue;
  }

  set value(next: unknown) {
    this.currentValue = next === null || next === undefined ? '' : String(next);
  }

  get valueAsNumber() {
    return this.currentValue.trim() === ''
      ? Number.NaN
      : Number(this.currentValue);
  }
  checked = false;

  constructor(
    readonly localName: string,
    readonly namespaceURI: string,
    ownerDocument: TestDocument
  ) {
    super(1, ownerDocument);
    Object.defineProperties(this, ELEMENT_FIELDS);
  }

  [inspect.custom]() {
    const attributes = [...this.attributes]
      .map(([name, value]) => ` ${name}="${value}"`)
      .join('');
    return `<${this.localName}${attributes}>`;
  }

  readonly dataset: Record<string, string> = new Proxy(
    {},
    {
      get: (_, key) =>
        typeof key === 'string'
          ? (this.getAttribute(dataAttribute(key)) ?? undefined)
          : undefined,
      set: (_, key, value) => {
        this.setAttribute(dataAttribute(String(key)), value);
        return true;
      },
      deleteProperty: (_, key) => {
        this.removeAttribute(dataAttribute(String(key)));
        return true;
      }
    }
  );

  readonly classList = {
    contains: (name: string) => this.classNames().includes(name),
    add: (...names: string[]) =>
      this.setClasses([...new Set([...this.classNames(), ...names])]),
    remove: (...names: string[]) =>
      this.setClasses(
        this.classNames().filter((name) => !names.includes(name))
      ),
    toggle: (name: string, force?: boolean) => {
      const on = force ?? !this.classNames().includes(name);
      if (on) this.classList.add(name);
      else this.classList.remove(name);
      return on;
    }
  };

  private classNames() {
    return this.className.split(/\s+/).filter(Boolean);
  }

  private setClasses(names: string[]) {
    this.setAttribute('class', names.join(' '));
  }

  get tagName() {
    return this.localName.toUpperCase();
  }

  get id() {
    return this.getAttribute('id') ?? '';
  }

  set id(value: string) {
    this.setAttribute('id', value);
  }

  get className() {
    return this.getAttribute('class') ?? '';
  }

  set className(value: string) {
    this.setAttribute('class', value);
  }

  get href() {
    return this.getAttribute('href') ?? '';
  }

  set href(value: string) {
    this.setAttribute('href', value);
  }

  get download() {
    return this.getAttribute('download') ?? '';
  }

  set download(value: string) {
    this.setAttribute('download', value);
  }

  get draggable() {
    return this.getAttribute('draggable') === 'true';
  }

  set draggable(value: boolean) {
    this.setAttribute('draggable', value);
  }

  get htmlFor() {
    return this.getAttribute('for') ?? '';
  }

  set htmlFor(value: string) {
    this.setAttribute('for', value);
  }

  get firstElementChild(): TestElement | null {
    return this.children[0] ?? null;
  }

  get lastElementChild(): TestElement | null {
    return this.children.at(-1) ?? null;
  }

  get children(): TestElement[] {
    return this.childNodes.filter(
      (child): child is TestElement => child instanceof TestElement
    );
  }

  get disabled() {
    return this.hasAttribute('disabled');
  }

  private attributeName(name: string) {
    return this.namespaceURI === HTML_NAMESPACE ? name.toLowerCase() : name;
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(this.attributeName(name)) ?? null;
  }

  hasAttribute(name: string) {
    return this.attributes.has(this.attributeName(name));
  }

  setAttribute(name: string, value: unknown) {
    this.attributes.set(this.attributeName(name), String(value));
  }

  removeAttribute(name: string) {
    this.attributes.delete(this.attributeName(name));
  }

  toggleAttribute(name: string, force = !this.hasAttribute(name)) {
    if (force) this.setAttribute(name, '');
    else this.removeAttribute(name);
    return force;
  }

  get type() {
    return (
      this.getAttribute('type') ?? (this.localName === 'input' ? 'text' : '')
    );
  }

  set type(value: string) {
    this.setAttribute('type', value);
  }

  private parsedMarkup = '';

  get innerHTML() {
    return this.parsedMarkup || innerMarkup(this);
  }

  set innerHTML(markup: string) {
    this.replaceChildren();
    this.parsedMarkup = markup;
  }

  cloneNode(_deep: true) {
    return cloneTree(this, this.ownerDocument!) as TestElement;
  }

  get form(): TestElement | null {
    return ['input', 'select', 'textarea', 'button'].includes(this.localName)
      ? this.closest('form')
      : null;
  }

  setPointerCapture() {}

  releasePointerCapture() {}

  getAnimations(): Animation[] {
    return [];
  }

  focus() {
    const document = this.ownerDocument;
    if (!document || document.activeElement === this) return;
    const previous = document.activeElement;
    document.activeElement = this;
    const related =
      previous === document.body || !previous?.isConnected ? null : previous;
    related?.loseFocus(this);
    this.dispatchEvent(focusEvent('focus', false, related));
    this.dispatchEvent(focusEvent('focusin', true, related));
  }

  loseFocus(related: TestElement | null) {
    this.dispatchEvent(focusEvent('blur', false, related));
    this.dispatchEvent(focusEvent('focusout', true, related));
  }

  click() {
    if (this.localName === 'a' && this.hasAttribute('download'))
      downloads.push({
        name: this.download,
        href: this.href,
        blob: resolveObjectURL(this.href) as Blob | undefined
      });
    const event = new Event('click', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'button', { value: 0 });
    this.dispatchEvent(event);
  }

  blur() {
    const document = this.ownerDocument;
    if (document?.activeElement !== this) return;
    document.activeElement = document.body;
    this.loseFocus(null);
  }

  getBoundingClientRect() {
    return layoutRects.get(this) ?? emptyRect();
  }

  getClientRects() {
    return [];
  }

  scrollIntoView() {}

  scrollTo() {}

  getContext() {
    return null;
  }

  toDataURL() {
    return 'data:,';
  }

  matches(selector: string): boolean {
    return selectorGroups(selector).some((group) => matchesChain(this, group));
  }

  closest(selector: string): TestElement | null {
    for (
      let current = elementOrNull(this);
      current;
      current = elementOrNull(current.parentNode)
    )
      if (current.matches(selector)) return current;
    return null;
  }

  querySelectorAll(selector: string): TestElement[] {
    return descendants(this).filter((element) => element.matches(selector));
  }

  querySelector(selector: string): TestElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

function dataAttribute(key: string) {
  return `data-${key.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

export function elementOrNull(node: TestNode | null): TestElement | null {
  return node instanceof TestElement ? node : null;
}

export function descendants(root: TestNode): TestElement[] {
  return root.childNodes.flatMap((child) =>
    child instanceof TestElement ? [child, ...descendants(child)] : []
  );
}

function focusEvent(
  type: string,
  bubbles: boolean,
  relatedTarget: TestElement | null
) {
  const event = new Event(type, { bubbles });
  Object.defineProperty(event, 'relatedTarget', { value: relatedTarget });
  return event;
}
