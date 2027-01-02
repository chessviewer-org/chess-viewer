import { type Listener } from './constants';
import { type TestDocument } from './document';
import { type TestElement } from './element';

type ListenerOptions = boolean | AddEventListenerOptions;

const isCapture = (options: ListenerOptions = false) =>
  typeof options === 'boolean' ? options : options.capture === true;

const sameListener = (
  known: Listener,
  handle: Listener['handle'],
  capture: boolean
) => known.handle === handle && known.capture === capture;

export const hidden = (keys: readonly string[]): PropertyDescriptorMap =>
  Object.fromEntries(keys.map((key) => [key, { enumerable: false }]));

const NODE_FIELDS = hidden([
  'childNodes',
  'parentNode',
  'listeners',
  'ownerDocument'
]);

export class TestNode {
  static readonly TEXT_NODE = 3;

  readonly childNodes: TestNode[] = [];
  parentNode: TestElement | null = null;
  private readonly listeners = new Map<string, Listener[]>();

  constructor(
    readonly nodeType: number,
    readonly ownerDocument: TestDocument | null
  ) {
    Object.defineProperties(this, NODE_FIELDS);
  }

  get isConnected(): boolean {
    return this.parentNode ? this.parentNode.isConnected : this.nodeType === 9;
  }

  get parentElement(): TestElement | null {
    return this.parentNode?.nodeType === 1 ? this.parentNode : null;
  }

  get firstChild(): TestNode | null {
    return this.childNodes[0] ?? null;
  }

  get lastChild(): TestNode | null {
    return this.childNodes.at(-1) ?? null;
  }

  get nextSibling(): TestNode | null {
    const siblings = this.parentNode?.childNodes;
    return siblings?.[siblings.indexOf(this) + 1] ?? null;
  }

  get previousSibling(): TestNode | null {
    const siblings = this.parentNode?.childNodes;
    return siblings?.[siblings.indexOf(this) - 1] ?? null;
  }

  get textContent(): string {
    return this.childNodes.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    if (value && this.ownerDocument)
      this.appendChild(this.ownerDocument.createTextNode(value));
  }

  appendChild<T extends TestNode>(child: T): T {
    return this.insertBefore(child, null);
  }

  prepend(child: TestNode) {
    this.insertBefore(child, this.firstChild);
  }

  insertBefore<T extends TestNode>(child: T, reference: TestNode | null): T {
    child.parentNode?.removeChild(child);
    const index =
      reference === null
        ? this.childNodes.length
        : this.childNodes.indexOf(reference);
    if (index < 0) throw new Error('The reference node is not a child.');
    this.childNodes.splice(index, 0, child);
    child.parentNode = this as unknown as TestElement;
    return child;
  }

  removeChild<T extends TestNode>(child: T): T {
    if (!this.childNodes.includes(child))
      throw new Error('The node is not a child.');
    const focused = this.ownerDocument?.activeElement;
    if (
      focused &&
      focused !== this.ownerDocument?.body &&
      child.contains(focused)
    )
      focused.blur();
    const index = this.childNodes.indexOf(child);
    if (index < 0) return child;
    this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }

  remove() {
    this.parentNode?.removeChild(this);
  }

  after(node: TestNode) {
    this.parentNode?.insertBefore(node, this.nextSibling);
  }

  append(...nodes: TestNode[]) {
    for (const node of nodes) this.appendChild(node);
  }

  replaceChildren(...nodes: TestNode[]) {
    for (const child of [...this.childNodes]) this.removeChild(child);
    this.append(...nodes);
  }

  contains(node: TestNode | null): boolean {
    for (let current = node; current; current = current.parentNode)
      if (current === this) return true;
    return false;
  }

  addEventListener(
    type: string,
    handle: EventListenerOrEventListenerObject,
    options?: ListenerOptions
  ) {
    const list = this.listeners.get(type) ?? [];
    const capture = isCapture(options);
    if (!list.some((known) => sameListener(known, handle, capture)))
      list.push({ handle, capture });
    this.listeners.set(type, list);
  }

  removeEventListener(
    type: string,
    handle: EventListenerOrEventListenerObject,
    options?: ListenerOptions
  ) {
    const list = this.listeners.get(type) ?? [];
    const capture = isCapture(options);
    this.listeners.set(
      type,
      list.filter((known) => !sameListener(known, handle, capture))
    );
  }

  notify(event: Event, capture: boolean) {
    for (const known of [...(this.listeners.get(event.type) ?? [])]) {
      if (known.capture !== capture) continue;
      if (typeof known.handle === 'function') known.handle.call(this, event);
      else known.handle.handleEvent(event);
    }
  }

  dispatchEvent(event: Event): boolean {
    Object.defineProperty(event, 'target', {
      value: this,
      configurable: true
    });
    const parents: TestNode[] = [];
    for (let parent = this.parentNode; parent; parent = parent.parentNode)
      parents.push(parent);
    const steps: Array<[TestNode, boolean]> = [
      ...[...parents]
        .reverse()
        .map((node): [TestNode, boolean] => [node, true]),
      [this, true],
      [this, false],
      ...(event.bubbles ? parents : []).map((node): [TestNode, boolean] => [
        node,
        false
      ])
    ];
    for (const [current, capture] of steps) {
      if (event.cancelBubble) break;
      Object.defineProperty(event, 'currentTarget', {
        value: current,
        configurable: true
      });
      current.notify(event, capture);
    }
    const root = parents.at(-1) ?? this;
    if (event.bubbles && !event.cancelBubble && root.nodeType === 9)
      window.dispatchEvent(event);
    return !event.defaultPrevented;
  }
}

export class TestText extends TestNode {
  constructor(
    public data: string,
    ownerDocument: TestDocument
  ) {
    super(3, ownerDocument);
  }

  override get textContent() {
    return this.data;
  }

  override set textContent(value: string) {
    this.data = value;
  }

  get nodeValue() {
    return this.data;
  }
}

export class TestComment extends TestNode {
  constructor(
    readonly data: string,
    ownerDocument: TestDocument
  ) {
    super(8, ownerDocument);
  }

  override get textContent() {
    return this.data;
  }
}

export class TestStyle {
  [property: string]: unknown;

  setProperty(name: string, value: string) {
    this[name] = String(value);
  }

  removeProperty(name: string) {
    delete this[name];
  }

  getPropertyValue(name: string): string {
    const value = this[name];
    return typeof value === 'string' ? value : '';
  }

  get cssText(): string {
    return Object.entries(this)
      .map(([name, value]) => `${name}: ${String(value)}`)
      .join('; ');
  }

  set cssText(text: string) {
    for (const key of Object.keys(this)) delete this[key];
    for (const declaration of text.split(';')) {
      const [name, ...rest] = declaration.split(':');
      if (name?.trim() && rest.length > 0)
        this[name.trim()] = rest.join(':').trim();
    }
  }
}
