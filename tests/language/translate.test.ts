import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { catalog as ar } from '@/lib/language/catalogs/ar';
import { catalog as az } from '@/lib/language/catalogs/az';
import { catalog as ru } from '@/lib/language/catalogs/ru';
import { loadLanguage, switchLanguage } from '@/lib/language/currentLanguage';
import { readLanguage, storeLanguage } from '@/lib/language/languages';
import { setCatalog, t, tCount, tKnown } from '@/lib/language/translate';

import { restoreStubs, stubProperty } from '@tests/support/globals';

import '@tests/support/domEnvironment';

const solutions = (count: number) =>
  tCount('{count} solution', '{count} solutions', count);

afterEach(() => {
  restoreStubs();
  setCatalog('en', null);
  localStorage.clear();
});

describe('translating', () => {
  test('English is the text in the code', () => {
    assert.equal(t('Settings'), 'Settings');
    assert.equal(
      t('Page {page} of {total}', { page: 2, total: 9 }),
      'Page 2 of 9'
    );
    assert.deepEqual([0, 1, 2].map(solutions), [
      '0 solutions',
      '1 solution',
      '2 solutions'
    ]);
  });

  test('a catalog replaces the text and keeps the values', () => {
    setCatalog('az', az);
    assert.equal(t('Settings'), 'Ayarlar');
    assert.equal(
      t('Page {page} of {total}', { page: 2, total: 9 }),
      'Səhifə 2 / 9'
    );
    assert.equal(
      t('Export failed: {reason}', { reason: '{format} $& $1' }),
      'Export alınmadı: {format} $& $1'
    );
  });

  test('counts follow the plural rules of the language', () => {
    setCatalog('ru', ru);
    assert.deepEqual([1, 2, 5, 11, 21, 22].map(solutions), [
      '1 решение',
      '2 решения',
      '5 решений',
      '11 решений',
      '21 решение',
      '22 решения'
    ]);
    setCatalog('ar', ar);
    assert.deepEqual([0, 1, 2, 3, 11, 100].map(solutions), [
      'لا حلول',
      'حل واحد',
      'حلّان',
      '3 حلول',
      '11 حلًا',
      '100 حل'
    ]);
  });

  test('text from outside is translated only when the catalog has it', () => {
    setCatalog('az', az);
    assert.equal(tKnown('white king'), 'ağ şah');
    for (const text of ['white grasshopper', 'toString', '{count} solutions'])
      assert.equal(tKnown(text), text);
  });
});

describe('the chosen language', () => {
  test('is English until a known one is stored', () => {
    assert.equal(readLanguage(), 'en');
    localStorage.setItem('cv_language', 'xx');
    assert.equal(readLanguage(), 'en');
    storeLanguage('tr');
    assert.equal(localStorage.getItem('cv_language'), 'tr');
    assert.equal(readLanguage(), 'tr');
  });

  test('is loaded at the start with its direction', async () => {
    await loadLanguage();
    assert.equal(t('Settings'), 'Settings');
    for (const [code, settings, direction] of [
      ['ar', 'الإعدادات', 'rtl'],
      ['az', 'Ayarlar', 'ltr'],
      ['de', 'Einstellungen', 'ltr'],
      ['fr', 'Paramètres', 'ltr'],
      ['ru', 'Настройки', 'ltr'],
      ['tr', 'Ayarlar', 'ltr']
    ] as const) {
      storeLanguage(code);
      await loadLanguage();
      assert.deepEqual(
        [
          t('Settings'),
          document.documentElement.lang,
          document.documentElement.dir
        ],
        [settings, code, direction]
      );
    }
  });

  test('the last of two quick choices wins', async () => {
    await Promise.all([switchLanguage('de'), switchLanguage('fr')]);
    assert.equal(t('Settings'), 'Paramètres');
    assert.equal(localStorage.getItem('cv_language'), 'fr');
  });

  test('a full storage is reported and leaves the stored one alone', () => {
    let reported = 0;
    const count = () => {
      reported += 1;
    };
    window.addEventListener('cv:storage-full', count);
    stubProperty(localStorage, 'setItem', () => {
      throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    });
    storeLanguage('de');
    window.removeEventListener('cv:storage-full', count);
    assert.equal(reported, 1);
    assert.equal(readLanguage(), 'en');
  });
});
