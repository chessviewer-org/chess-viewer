import { elementOrNull, type TestElement } from './element';

type Compound = {
  tag: string | null;
  id: string | null;
  classes: string[];
  attributes: Array<{ name: string; value: string | null }>;
};

type Chain = Array<{ compound: Compound; combinator: ' ' | '>' }>;

function parseCompound(source: string): Compound {
  const compound: Compound = {
    tag: null,
    id: null,
    classes: [],
    attributes: []
  };
  const pattern =
    /^([a-zA-Z][\w-]*|\*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g;
  for (const match of source.matchAll(pattern)) {
    if (match[1] && match[1] !== '*') compound.tag = match[1].toLowerCase();
    if (match[2]) compound.id = match[2];
    if (match[3]) compound.classes.push(match[3]);
    if (match[4])
      compound.attributes.push({ name: match[4], value: match[5] ?? null });
  }
  return compound;
}

const SELECTOR_TOKEN = /\[[^\]]*\]|"[^"]*"|'[^']*'|\s*>\s*|\s+|,|[^\s>,["']+/g;

export function selectorGroups(selector: string): Chain[] {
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
  const classes = element.className.split(/\s+/);
  return (
    (compound.tag === null || element.localName === compound.tag) &&
    (compound.id === null || element.id === compound.id) &&
    compound.classes.every((name) => classes.includes(name)) &&
    compound.attributes.every(({ name, value }) =>
      value === null
        ? element.hasAttribute(name)
        : element.getAttribute(name) === value
    )
  );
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
