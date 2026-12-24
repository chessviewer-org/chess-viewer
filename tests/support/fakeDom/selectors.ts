import { elementOrNull, type TestElement } from './element';

type Test = (element: TestElement) => boolean;

type Compound = Test[];

type Chain = Array<{ compound: Compound; combinator: ' ' | '>' }>;

const VALUE_TESTS: Record<string, (actual: string, value: string) => boolean> =
  {
    '=': (actual, value) => actual === value,
    '^=': (actual, value) => value !== '' && actual.startsWith(value),
    '$=': (actual, value) => value !== '' && actual.endsWith(value),
    '*=': (actual, value) => value !== '' && actual.includes(value)
  };

const STATES: Record<string, Test> = {
  disabled: (element) => element.hasAttribute('disabled'),
  'focus-visible': (element) => element.ownerDocument?.activeElement === element
};

const SIMPLE_SELECTOR =
  /^(?:(?<tag>[a-zA-Z][\w-]*|\*)|#(?<id>[\w-]+)|\.(?<name>[\w-]+)|\[(?<attribute>[\w-]+)(?:(?<operator>[\^$*]?=)["']?(?<value>[^"'\]]*)["']?)?\]|:not\((?<not>(?:\[[^\]]*\]|[^)[])+)\)|:(?<state>[\w-]+))/;

function parseSimple(source: string): { test: Test; length: number } {
  const match = SIMPLE_SELECTOR.exec(source);
  const parts = match?.groups;
  if (!match || !parts) throw new Error(`Unsupported selector: ${source}`);
  const { tag, id, name, attribute, operator, value = '', not, state } = parts;
  const { length } = match[0];
  const found = (test: Test) => ({ test, length });
  if (tag)
    return found(
      (element) => tag === '*' || element.localName === tag.toLowerCase()
    );
  if (id) return found((element) => element.id === id);
  if (name)
    return found((element) => element.className.split(/\s+/).includes(name));
  if (attribute) {
    if (!operator) return found((element) => element.hasAttribute(attribute));
    const compare = VALUE_TESTS[operator]!;
    return found((element) => {
      const actual = element.getAttribute(attribute);
      return actual !== null && compare(actual, value);
    });
  }
  if (not) {
    const inner = parseCompound(not);
    return found((element) => !matchesCompound(element, inner));
  }
  const test = state && STATES[state];
  if (!test) throw new Error(`Unsupported selector: ${source}`);
  return found(test);
}

function parseCompound(source: string): Compound {
  const compound: Compound = [];
  for (let rest = source; rest;) {
    const { test, length } = parseSimple(rest);
    compound.push(test);
    rest = rest.slice(length);
  }
  return compound;
}

const SELECTOR_TOKEN = /\[[^\]]*\]|"[^"]*"|'[^']*'|\s*>\s*|\s+|,|[^\s>,["']+/g;

const knownSelectors = new Map<string, readonly Chain[]>();

export function selectorGroups(selector: string): readonly Chain[] {
  const known = knownSelectors.get(selector);
  if (known) return known;
  const groups = parseSelector(selector);
  knownSelectors.set(selector, groups);
  return groups;
}

function parseSelector(selector: string): Chain[] {
  const groups: Chain[] = [[]];
  let compound = '';
  let combinator: ' ' | '>' = ' ';
  const flush = () => {
    if (!compound) return;
    groups.at(-1)!.push({ compound: parseCompound(compound), combinator });
    compound = '';
    combinator = ' ';
  };
  for (const [token] of selector.trim().matchAll(SELECTOR_TOKEN)) {
    if (token === ',') {
      flush();
      groups.push([]);
    } else if (token.trim() === '>') {
      flush();
      combinator = '>';
    } else if (!token.trim()) flush();
    else compound += token;
  }
  flush();
  return groups;
}

function matchesCompound(element: TestElement, compound: Compound) {
  return compound.every((test) => test(element));
}

export function matchesChain(element: TestElement, chain: Chain): boolean {
  const last = chain.at(-1);
  if (!last || !matchesCompound(element, last.compound)) return false;
  const rest = chain.slice(0, -1);
  if (rest.length === 0) return true;
  const parentElement = elementOrNull(element.parentNode);
  if (last.combinator === '>')
    return parentElement !== null && matchesChain(parentElement, rest);
  for (
    let parent = parentElement;
    parent;
    parent = elementOrNull(parent.parentNode)
  )
    if (matchesChain(parent, rest)) return true;
  return false;
}
