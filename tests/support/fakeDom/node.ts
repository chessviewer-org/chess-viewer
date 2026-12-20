import { type Listener } from './constants';
import { type TestDocument } from './document';
import { type TestElement } from './element';

export function hideFields(target: object, keys: readonly string[]) {
  for (const key of keys)
    Object.defineProperty(target, key, { enumerable: false });
}

export class TestNode {
  readonly childNodes: TestNode[] = [];
  parentNode: TestElement | null = null;
  private readonly listeners = new Map<string, Listener[]>();

  constructor(
    readonly nodeType: number,
    readonly ownerDocument: TestDocument | null
  ) {
    hideFields(this, [
      'childNodes',
      'parentNode',
      'listeners',
      'ownerDocument'
    ]);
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
    const index = this.childNodes.indexOf(child);
    if (index < 0) throw new Error('The node is not a child.');
    this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }

  remove() {
    this.parentNode?.removeChild(this);
  }

  contains(node: TestNode | null): boolean {
    for (let current = node; current; current = current.parentNode)
      if (current === this) return true;
    return false;
  }

  addEventListener(type: string, handle: EventListenerOrEventListenerObject) {
    const list = this.listeners.get(type) ?? [];
    if (!list.some((listener) => listener.handle === handle))
      list.push({ handle });
    this.listeners.set(type, list);
  }

  removeEventListener(
    type: string,
    handle: EventListenerOrEventListenerObject
  ) {
    const list = this.listeners.get(type) ?? [];
    this.listeners.set(
      type,
      list.filter((listener) => listener.handle !== handle)
    );
  }

  dispatchEvent(event: Event): boolean {
    Object.defineProperty(event, 'target', {
      value: this,
      configurable: true
    });
    const path: TestNode[] = [this];
    for (
      let parent = this.parentNode;
      event.bubbles && parent;
      parent = parent.parentNode
    )
      path.push(parent);
    for (const current of path) {
      Object.defineProperty(event, 'currentTarget', {
        value: current,
        configurable: true
      });
      for (const { handle } of [...(current.listeners.get(event.type) ?? [])])
        if (typeof handle === 'function') handle.call(current, event);
        else handle.handleEvent(event);
      if (event.cancelBubble) break;
    }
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

export class TestStyle {
  [property: string]: unknown;

  setProperty(name: string, value: string) {
    this[name] = value;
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
