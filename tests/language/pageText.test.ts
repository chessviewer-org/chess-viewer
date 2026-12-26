import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import type { LanguageCode } from '@/lib/language/languages';
import { loadPageTexts, pageText } from '@/lib/language/pageText';
import { setCatalog } from '@/lib/language/translate';

afterEach(async () => {
  setCatalog('en', null);
  await loadPageTexts('en');
});

function texts() {
  const loaded: LanguageCode[] = [];
  const loader = (code: LanguageCode) => () => {
    loaded.push(code);
    return Promise.resolve(`text in ${code}`);
  };
  const page = pageText({
    ar: loader('ar'),
    az: loader('az'),
    de: loader('de'),
    en: loader('en'),
    fr: loader('fr'),
    ru: loader('ru'),
    tr: loader('tr')
  });
  return { loaded, page };
}

describe('the text of a page', () => {
  test('cannot be read before it is loaded', () => {
    assert.throws(() => texts().page.read(), /read before it was loaded/);
  });

  test('is loaded once, in the wanted language only', async () => {
    const { loaded, page } = texts();
    await loadPageTexts('de');
    assert.deepEqual(loaded, []);
    await page.load();
    await page.load();
    await loadPageTexts('de');
    assert.deepEqual(loaded, ['de']);
  });

  test('follows the language and keeps the old one until then', async () => {
    const { loaded, page } = texts();
    await page.load();
    await loadPageTexts('ru');
    assert.equal(page.read(), 'text in en');
    setCatalog('ru', null);
    assert.equal(page.read(), 'text in ru');
    assert.deepEqual(loaded, ['en', 'ru']);
  });

  test('is shown in a loaded language when the current one is missing', async () => {
    const { page } = texts();
    await page.load();
    setCatalog('tr', null);
    assert.equal(page.read(), 'text in en');
  });
});
