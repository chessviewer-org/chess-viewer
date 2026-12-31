import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { BOARD_THEMES } from 'problemist';
import { FAIRY_FAMILIES } from 'problemist/fairy';
import { POPEYE_GOALS } from 'problemist/popeye';

import type { PluralForms } from '@/lib/language/catalog';
import { catalog as ar } from '@/lib/language/catalogs/ar';
import { catalog as az } from '@/lib/language/catalogs/az';
import { catalog as de } from '@/lib/language/catalogs/de';
import { catalog as fr } from '@/lib/language/catalogs/fr';
import { catalog as ru } from '@/lib/language/catalogs/ru';
import { catalog as tr } from '@/lib/language/catalogs/tr';
import { LANGUAGES } from '@/lib/language/languages';

const CATALOGS: Record<string, Record<string, string | PluralForms>> = {
  ar,
  az,
  de,
  fr,
  ru,
  tr
};

const FROM_THE_PACKAGE = [
  ...FAIRY_FAMILIES.map(({ label }) => label),
  ...Object.values(BOARD_THEMES).map(({ name }) => name),
  ...POPEYE_GOALS.map(({ detail }) => detail)
].filter((name) => name !== 'Chess81');

const COMPUTED = new Set([
  ...FROM_THE_PACKAGE,
  'Checkmate. White wins.',
  'Checkmate. Black wins.',
  ...[
    'up',
    'down',
    'left',
    'right',
    'up-left',
    'up-right',
    'down-left',
    'down-right'
  ].map((way) => `Shift the diagram one square ${way}.`),
  ...['white', 'black'].flatMap((side) =>
    ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'].map(
      (piece) => `${side} ${piece}`
    )
  )
]);

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();

test('every language except English has a catalog', () => {
  assert.deepEqual(
    Object.keys(CATALOGS),
    LANGUAGES.map(({ code }) => code)
      .filter((code) => code !== 'en')
      .sort()
  );
});

for (const [code, catalog] of Object.entries(CATALOGS))
  describe(`the ${code} catalog`, () => {
    test('has exactly the phrases of the reference', () => {
      assert.deepEqual(Object.keys(catalog).sort(), Object.keys(az).sort());
    });

    test('keeps the placeholders and leaves nothing blank', () => {
      for (const [phrase, translation] of Object.entries(catalog)) {
        if (typeof translation !== 'string') continue;
        assert.equal(translation.trim(), translation, phrase);
        assert.notEqual(translation, '', phrase);
        assert.deepEqual(
          placeholders(translation),
          placeholders(phrase),
          phrase
        );
      }
    });

    test('has every plural form its language uses', () => {
      const { pluralCategories } = new Intl.PluralRules(code).resolvedOptions();
      const counted = Object.entries(catalog).filter(
        (entry): entry is [string, PluralForms] => typeof entry[1] !== 'string'
      );
      assert.equal(counted.length, 12);
      for (const [phrase, forms] of counted) {
        assert.deepEqual(
          Object.keys(forms).sort(),
          [...pluralCategories].sort(),
          phrase
        );
        assert.deepEqual(placeholders(forms.other), ['count'], phrase);
      }
    });
  });

test('the names of piece families, goals and board themes are translated', () => {
  assert.deepEqual(
    FROM_THE_PACKAGE.filter((name) => !Object.hasOwn(az, name)),
    []
  );
});

test('every phrase is still used by the site', () => {
  const source = globSync('src/**/*.{ts,tsx}')
    .filter((file) => !/language\/catalogs|\/content\//.test(file))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  const unused = Object.keys(az).filter(
    (phrase) =>
      !COMPUTED.has(phrase) &&
      !source.includes(`'${phrase}'`) &&
      !source.includes(`"${phrase}"`)
  );
  assert.deepEqual(unused, []);
});

test('no text in the markup skips the translation', () => {
  const literal =
    /\b(?:label|title|placeholder|alt|aria-label|ariaLabel|description|hint)="[A-Z][a-z]+(?: [a-z]+)*"/g;
  const found = globSync('src/**/*.tsx').flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(literal)].map(
      ([match]) => `${file}: ${match}`
    )
  );
  assert.deepEqual(found, []);
});
