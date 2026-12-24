import { type TestDocument } from './document';
import { TestElement } from './element';
import { type TestNode, TestText } from './node';

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'link', 'meta']);
const RAW_TEXT_TAGS = new Set(['script', 'style']);

const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const escapeAttribute = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

function attributesOf(element: TestElement): string {
  const entries = [...element.attributes];
  const style = element.style.cssText;
  if (style && !element.attributes.has('style')) entries.push(['style', style]);
  return entries
    .map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`)
    .join('');
}

function markupOf(node: TestNode): string {
  if (node.nodeType === 8) return `<!--${node.textContent}-->`;
  if (node instanceof TestText)
    return RAW_TEXT_TAGS.has(node.parentNode?.localName ?? '')
      ? node.data
      : escapeText(node.data);
  if (!(node instanceof TestElement)) return innerMarkup(node);
  const open = `<${node.localName}${attributesOf(node)}>`;
  return VOID_TAGS.has(node.localName)
    ? open
    : `${open}${node.innerHTML}</${node.localName}>`;
}

export function innerMarkup(node: TestNode): string {
  return node.childNodes.map(markupOf).join('');
}

export function cloneTree(node: TestNode, document: TestDocument): TestNode {
  if (node instanceof TestText) return document.createTextNode(node.data);
  if (!(node instanceof TestElement))
    return document.createComment(node.textContent);
  const copy = document.createElementNS(node.namespaceURI, node.localName);
  for (const [name, value] of node.attributes) copy.setAttribute(name, value);
  copy.style.cssText = node.style.cssText;
  for (const child of node.childNodes)
    copy.appendChild(cloneTree(child, document));
  return copy;
}

export function textNodes(node: TestNode): TestText[] {
  return node.childNodes.flatMap((child) =>
    child instanceof TestText ? [child] : textNodes(child)
  );
}
