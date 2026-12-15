import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import { compile } from 'sass';

const SRC = path.resolve('src');
const MODULES = globSync('src/**/*.module.scss').sort();

const aliasImporter = {
  findFileUrl(url: string) {
    return url.startsWith('@/')
      ? pathToFileURL(path.join(SRC, url.slice(2)))
      : null;
  }
};

function exportedClasses(file: string): string[] {
  const { css } = compile(file, { importers: [aliasImporter] });
  const classes = new Set<string>();
  postcss.parse(css).walkRules((rule) => {
    if (
      rule.parent?.type === 'atrule' &&
      rule.parent.name.endsWith('keyframes')
    )
      return;
    const local = rule.selector
      .replace(/:global\((?:[^()]|\([^()]*\))*\)/g, '')
      .replace(/\[[^\]]*\]/g, '');
    for (const [, name] of local.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g))
      if (name) classes.add(name);
  });
  return [...classes].sort();
}

function declaredClasses(file: string): string[] {
  const source = readFileSync(`${file}.d.ts`, 'utf8');
  return [...source.matchAll(/readonly\s+'?([\w-]+)'?\s*:\s*string/g)]
    .map(([, name]) => name ?? '')
    .sort();
}

describe('CSS module type declarations', () => {
  test('the project has CSS modules to check', () => {
    assert.ok(MODULES.length > 0, 'no *.module.scss files were found');
  });

  for (const file of MODULES)
    test(`${file} declares exactly the classes it defines`, () => {
      assert.ok(existsSync(`${file}.d.ts`), `${file}.d.ts is missing`);
      assert.deepStrictEqual(declaredClasses(file), exportedClasses(file));
    });
});

describe('fairy palette tab labels', () => {
  const file = path.join(
    SRC,
    'components/interactions/PiecePalette/styles/fairy-palette.module.scss'
  );
  const { css } = compile(file, { importers: [aliasImporter] });
  const root = postcss.parse(css);
  const labels = new Map<string, string>();

  root.walkRules(/^\.tabLabel(Full|Short)$/, (rule) => {
    const condition =
      rule.parent?.type === 'atrule'
        ? `${rule.parent.name} ${rule.parent.params}`
        : 'always';
    let display: string | undefined;
    rule.walkDecls('display', (decl) => {
      display = decl.value;
    });
    assert.ok(display, `${rule.selector} has no display declaration`);
    labels.set(`${condition} ${rule.selector}`, display);
  });

  test('the labels switch from short to full at 760px of viewport width', () => {
    assert.deepStrictEqual(
      [...labels],
      [
        ['always .tabLabelShort', 'none'],
        ['media (width < 760px) .tabLabelFull', 'none'],
        ['media (width < 760px) .tabLabelShort', 'inline']
      ]
    );
  });
});
