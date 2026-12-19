import { testDocument } from './document';
import { descendants, elementOrNull, type TestElement } from './element';
import { TestText } from './node';

const IMPLICIT_ROLES: Array<[string, (element: TestElement) => boolean]> = [
  ['button', (element) => element.localName === 'button'],
  [
    'link',
    (element) => element.localName === 'a' && element.hasAttribute('href')
  ],
  ['heading', (element) => /^h[1-6]$/.test(element.localName)],
  [
    'checkbox',
    (element) =>
      element.localName === 'input' &&
      element.getAttribute('type') === 'checkbox'
  ],
  [
    'radio',
    (element) =>
      element.localName === 'input' && element.getAttribute('type') === 'radio'
  ],
  [
    'slider',
    (element) =>
      element.localName === 'input' && element.getAttribute('type') === 'range'
  ],
  ['combobox', (element) => element.localName === 'select'],
  [
    'textbox',
    (element) =>
      element.localName === 'textarea' ||
      (element.localName === 'input' &&
        ['text', 'email', 'url', null].includes(element.getAttribute('type')))
  ],
  [
    'searchbox',
    (element) =>
      element.localName === 'input' && element.getAttribute('type') === 'search'
  ],
  [
    'list',
    (element) => element.localName === 'ul' || element.localName === 'ol'
  ],
  ['navigation', (element) => element.localName === 'nav'],
  ['listitem', (element) => element.localName === 'li'],
  [
    'region',
    (element) =>
      element.localName === 'section' &&
      (element.hasAttribute('aria-label') ||
        element.hasAttribute('aria-labelledby'))
  ]
];

function roleOf(element: TestElement): string | null {
  return (
    element.getAttribute('role') ??
    IMPLICIT_ROLES.find(([, test]) => test(element))?.[0] ??
    null
  );
}

function isHidden(element: TestElement): boolean {
  for (
    let current = elementOrNull(element);
    current;
    current = elementOrNull(current.parentNode)
  )
    if (
      current.hasAttribute('hidden') ||
      current.getAttribute('aria-hidden') === 'true'
    )
      return true;
  return false;
}

function normalize(text: string) {
  return text.replaceAll(/\s+/g, ' ').trim();
}

export function accessibleName(element: TestElement): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) return normalize(ariaLabel);
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy)
    return normalize(
      labelledBy
        .split(/\s+/)
        .map((id) => testDocument.querySelector(`#${id}`)?.textContent ?? '')
        .join(' ')
    );
  const label =
    (element.id
      ? testDocument.querySelector(`label[for=${element.id}]`)
      : null) ?? element.closest('label');
  return normalize((label ?? element).textContent);
}

type TextMatch = string | RegExp;

function textMatches(actual: string, expected: TextMatch) {
  return typeof expected === 'string'
    ? actual === expected
    : expected.test(actual);
}

function single<T>(found: T[], description: string): T {
  if (found.length !== 1)
    throw new Error(`Expected one ${description}, found ${found.length}.`);
  return found[0]!;
}

export const screen = {
  getAllByRole(role: string, options: { name?: TextMatch } = {}) {
    return descendants(testDocument.body).filter(
      (element) =>
        roleOf(element) === role &&
        !isHidden(element) &&
        (options.name === undefined ||
          textMatches(accessibleName(element), options.name))
    );
  },
  getByRole(role: string, options: { name?: TextMatch } = {}) {
    return single(
      screen.getAllByRole(role, options),
      `${role}${options.name === undefined ? '' : ` named ${String(options.name)}`}`
    );
  },
  queryByRole(role: string, options: { name?: TextMatch } = {}) {
    return screen.getAllByRole(role, options)[0] ?? null;
  },
  getAllByText(text: TextMatch) {
    return descendants(testDocument.body).filter(
      (element) =>
        !isHidden(element) &&
        element.childNodes.some((child) => child instanceof TestText) &&
        textMatches(normalize(element.textContent), text)
    );
  },
  getByText(text: TextMatch) {
    return single(
      screen.getAllByText(text),
      `element with text ${String(text)}`
    );
  },
  queryByText(text: TextMatch) {
    return screen.getAllByText(text)[0] ?? null;
  },
  getByLabelText(text: TextMatch) {
    return single(
      descendants(testDocument.body).filter(
        (element) =>
          ['input', 'textarea', 'select'].includes(element.localName) &&
          textMatches(accessibleName(element), text)
      ),
      `control labelled ${String(text)}`
    );
  }
};
