import { HTML_NAMESPACE } from './constants';
import { descendants, TestElement } from './element';
import { emptyRect } from './layout';
import { textNodes } from './markup';
import { TestCanvas, TestImage } from './media';
import { TestComment, TestNode, TestText } from './node';

export class TestDocument extends TestNode {
  readonly documentElement: TestElement;
  readonly head: TestElement;
  readonly body: TestElement;
  activeElement: TestElement;
  visibilityState = 'visible';
  title = '';
  readonly fonts = Object.assign(new EventTarget(), {
    ready: Promise.resolve(),
    status: 'loaded',
    check: () => true,
    load: () => Promise.resolve([])
  });

  constructor() {
    super(9, null);
    this.documentElement = this.createElement('html');
    this.head = this.createElement('head');
    this.body = this.createElement('body');
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.appendChild(this.documentElement);
    this.activeElement = this.body;
  }

  createElement(tag: string) {
    const name = tag.toLowerCase();
    if (name === 'canvas') return new TestCanvas(this);
    if (name === 'img') return new TestImage();
    return new TestElement(name, HTML_NAMESPACE, this);
  }

  createElementNS(namespace: string | null, tag: string) {
    return namespace === HTML_NAMESPACE || namespace === null
      ? this.createElement(tag)
      : new TestElement(tag, namespace, this);
  }

  createRange() {
    return {
      selectNodeContents() {},
      setStart() {},
      setEnd() {},
      getBoundingClientRect: emptyRect,
      getClientRects: () => []
    };
  }

  createTextNode(text: string) {
    return new TestText(text, this);
  }

  createComment(text: string) {
    return new TestComment(text, this);
  }

  createTreeWalker(root: TestNode) {
    const nodes = textNodes(root);
    return { nextNode: () => nodes.shift() ?? null };
  }

  getElementById(id: string) {
    return id
      ? (descendants(this).find((element) => element.id === id) ?? null)
      : null;
  }

  querySelector(selector: string) {
    return this.documentElement.querySelector(selector);
  }

  querySelectorAll(selector: string) {
    return this.documentElement.querySelectorAll(selector);
  }
}

export const testDocument = new TestDocument();
