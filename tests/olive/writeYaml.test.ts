import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { readYamlDocuments } from '@/lib/yaml/readYaml';
import { writeYamlDocument } from '@/lib/yaml/writeYaml';
import type { YamlValue } from '@/lib/yaml/yamlValue';

const TEXTS = [
  '',
  ' ',
  'x',
  'x ',
  ' x',
  'yes',
  'No',
  'null',
  '~',
  '12',
  '-3',
  '0x1F',
  '1.5',
  '2009-02-01',
  'a: b',
  'a #b',
  '- a',
  "it's",
  '"q"',
  '[a]',
  '*a',
  '&a',
  '!a',
  '%a',
  '@a',
  '`a',
  '---',
  '...',
  'Family, Given',
  'Јаневски',
  '😀',
  'é',
  'a\\b',
  'a\nb',
  'a\n',
  'a\n\n',
  '\n',
  '\n\n',
  '\na',
  '  a\nb',
  'a\n  b\n',
  'a\n \nb',
  'tab\there',
  '\u0007',
  '\u0085',
  '\u2028',
  '\uFEFF',
  '\uD800',
  '\r',
  '\r\n'
];

describe('YAML writer', () => {
  test('writes the layout that Olive reads', () => {
    const entry = new Map<string, YamlValue>([
      ['authors', ['Loyd, Samuel', "O'Neil"]],
      [
        'source',
        new Map<string, YamlValue>([
          ['name', 'X: y'],
          ['year', 1880]
        ])
      ],
      ['twins', new Map()],
      ['options', []],
      ['none', null],
      ['yes', 'yes'],
      ['solution', '1.Sa1-c2 !\n  1...Kb1\n']
    ]);
    assert.equal(
      writeYamlDocument(entry),
      [
        '---',
        'authors:',
        '  - Loyd, Samuel',
        "  - 'O''Neil'",
        'source:',
        "  name: 'X: y'",
        '  year: 1880',
        'twins: {}',
        'options: []',
        'none: null',
        "'yes': 'yes'",
        'solution: |',
        '  1.Sa1-c2 !',
        '    1...Kb1',
        ''
      ].join('\n')
    );
  });

  test('every text comes back unchanged as a value, an item and a key', () => {
    for (const text of TEXTS) {
      const entry = new Map<string, YamlValue>([
        ['value', text],
        ['list', [text, [text]]],
        ['nested', new Map([[`${text}k`, text]])]
      ]);
      const written = writeYamlDocument(entry);
      assert.deepEqual(
        readYamlDocuments(`${written}${written}`).map(({ value, error }) => ({
          value,
          error
        })),
        [
          { value: entry, error: null },
          { value: entry, error: null }
        ],
        JSON.stringify(text)
      );
    }
  });

  test('escapes characters that YAML cannot hold as they are', () => {
    assert.equal(
      writeYamlDocument(new Map([['a', '\u0007\u0085\u2028\uFEFF\r']])),
      '---\na: "\\u0007\\u0085\\u2028\\ufeff\\r"\n'
    );
  });
});
