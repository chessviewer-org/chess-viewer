import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, test } from 'node:test';

import { pages } from '@/app/routes/pages';
import { DOC_CHAPTERS } from '@/config/docsChapters';
import { aboutText as aboutAr } from '@/views/about/content/ar';
import { aboutText as aboutAz } from '@/views/about/content/az';
import { aboutText as aboutDe } from '@/views/about/content/de';
import { aboutText as aboutEn } from '@/views/about/content/en';
import { aboutText as aboutFr } from '@/views/about/content/fr';
import { aboutText as aboutRu } from '@/views/about/content/ru';
import { aboutText as aboutTr } from '@/views/about/content/tr';
import { handbook as docsAr } from '@/views/docs/content/ar';
import { handbook as docsAz } from '@/views/docs/content/az';
import { handbook as docsDe } from '@/views/docs/content/de';
import { handbook as docsEn } from '@/views/docs/content/en';
import { handbook as docsFr } from '@/views/docs/content/fr';
import { handbook as docsRu } from '@/views/docs/content/ru';
import { handbook as docsTr } from '@/views/docs/content/tr';

const ENGLISH = { docs: docsEn, about: aboutEn };
const TRANSLATIONS = {
  ar: { docs: docsAr, about: aboutAr },
  az: { docs: docsAz, about: aboutAz },
  de: { docs: docsDe, about: aboutDe },
  fr: { docs: docsFr, about: aboutFr },
  ru: { docs: docsRu, about: aboutRu },
  tr: { docs: docsTr, about: aboutTr }
};

const FIXED = /`[^`]+`|\[\[.+?\]\]|\]\([^)]+\)|\{\w+\}/g;
const MARKUP = /\*\*.+?\*\*|`[^`]+`|\[\[.+?\]\]|\[[^\]]+\]\([^)]+\)/g;

function texts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, part]) =>
    texts(part, `${path}/${key}`)
  );
}

const fixedParts = (text: string) => (text.match(FIXED) ?? []).sort();
const boldParts = (text: string) => text.split('**').length;

for (const [code, translation] of Object.entries(TRANSLATIONS))
  test(`the ${code} pages keep every link, key, code and value`, () => {
    const translated = new Map(texts(translation));
    const english = texts(ENGLISH);
    assert.deepEqual(
      [...translated.keys()],
      english.map(([path]) => path)
    );
    for (const [path, text] of english) {
      const own = translated.get(path)!;
      assert.notEqual(own.trim(), '', path);
      assert.deepEqual(fixedParts(own), fixedParts(text), path);
      assert.equal(boldParts(own), boldParts(text), path);
    }
  });

describe('the text of Docs and About', () => {
  const all = Object.values({ en: ENGLISH, ...TRANSLATIONS }).flatMap((text) =>
    texts(text)
  );

  test('leaves no markup open', () => {
    const open = all.filter(
      ([path, text]) =>
        !path.endsWith('/pre') &&
        /\*\*|`|\[\[|\]\(/.test(text.replaceAll(MARKUP, ''))
    );
    assert.deepEqual(open, []);
  });

  test('links only to pages and files that exist', () => {
    const targets = new Set(
      all.flatMap(([, text]) =>
        [...text.matchAll(/\]\((\/[^)?]*)[^)]*\)/g)].map((match) => match[1]!)
      )
    );
    assert.ok(targets.size > 10);
    const missing = [...targets].filter((target) =>
      target.includes('.')
        ? !existsSync(`public${target}`)
        : !Object.hasOwn(pages, target)
    );
    assert.deepEqual(missing, []);
  });

  test('has every chapter of the handbook and no two equal rows', () => {
    assert.deepEqual(
      Object.keys(docsEn).sort(),
      ['page', 'overview', ...DOC_CHAPTERS].sort()
    );
    for (const { docs } of [ENGLISH, ...Object.values(TRANSLATIONS)])
      for (const [id, chapter] of Object.entries(docs)) {
        if (!('topics' in chapter)) continue;
        for (const topic of Object.values(chapter.topics))
          for (const block of topic.body as readonly unknown[]) {
            if (typeof block === 'string') continue;
            const keys = block as Record<string, readonly string[]>;
            const { steps = [], bullets = [], head = [], rows = [] } = keys;
            for (const list of [
              steps,
              bullets,
              head,
              rows.map((row) => row[0]!)
            ])
              assert.equal(new Set(list).size, list.length, `${id} ${list[0]}`);
          }
      }
  });
});
