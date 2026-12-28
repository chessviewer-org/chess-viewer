import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { readYamlDocuments } from '@/lib/yaml/readYaml';
import type { YamlValue } from '@/lib/yaml/yamlValue';

const plain = (value: YamlValue): unknown => {
  if (Array.isArray(value)) return value.map(plain);
  if (value instanceof Map)
    return [...value].map(([key, item]) => [key, plain(item)]);
  return value;
};
const read = (source: string) =>
  readYamlDocuments(source).map(({ value, error }) =>
    error ? error.message : plain(value)
  );
const one = (...lines: string[]) => {
  const documents = read(lines.join('\n'));
  assert.equal(documents.length, 1);
  return documents[0];
};

describe('YAML collections', () => {
  test('reads nested maps and lists, indented or not', () => {
    assert.deepEqual(one('a:', '- x', '- y', 'b:', '  - z', '  -', 'c: {}'), [
      ['a', ['x', 'y']],
      ['b', ['z', null]],
      ['c', []]
    ]);
    assert.deepEqual(one('- - 1', '  - k: v', '    m:', '      n: 2', '- x'), [
      [
        1,
        [
          ['k', 'v'],
          ['m', [['n', 2]]]
        ]
      ],
      'x'
    ]);
  });

  test('reads flow collections over several lines', () => {
    assert.deepEqual(
      one('a: [Ke4, "x, y",', "  'it''s', [1], {k: v, e}] # end", 'b: [p q,]'),
      [
        [
          'a',
          [
            'Ke4',
            'x, y',
            "it's",
            [1],
            [
              ['k', 'v'],
              ['e', null]
            ]
          ]
        ],
        ['b', ['p q']]
      ]
    );
  });

  test('keeps keys that look like object internals as data', () => {
    const [document] = readYamlDocuments('__proto__:\n  x: 1\nconstructor: 2');
    assert.deepEqual(plain(document!.value), [
      ['__proto__', [['x', 1]]],
      ['constructor', 2]
    ]);
    assert.equal(({} as Record<string, unknown>)['x'], undefined);
  });

  test('shares an anchored value instead of copying it', () => {
    const [document] = readYamlDocuments('a: &j [x]\nb: *j\nc: [&k y, *k]');
    const map = document!.value as Map<string, YamlValue>;
    assert.equal(map.get('a'), map.get('b'));
    assert.deepEqual(map.get('c'), ['y', 'y']);
  });
});

describe('YAML scalars', () => {
  test('turns only plain integers and nulls into values', () => {
    assert.deepEqual(
      one('- 2009', '- 0', '- 012', "- '7'", '- 1.5', '- ~', '- null', '- yes'),
      [2009, 0, '012', '7', '1.5', null, null, 'yes']
    );
  });

  test('ends plain text at a comment and at a colon with a space only', () => {
    assert.deepEqual(one('a: h#2 # note', 'b: 1:2', 'c: x#y', 'd: -1.x'), [
      ['a', 'h#2'],
      ['b', '1:2'],
      ['c', 'x#y'],
      ['d', '-1.x']
    ]);
    assert.equal(one('a: b: c'), 'Invalid YAML at line 1.');
  });

  test('folds plain and quoted text over lines', () => {
    assert.deepEqual(
      one(
        'a: one',
        '  two',
        '',
        '  three',
        "b: 'p",
        '',
        "  q'",
        'c: "r\\',
        '  \\ s"'
      ),
      [
        ['a', 'one two\nthree'],
        ['b', 'p\nq'],
        ['c', 'r s']
      ]
    );
  });

  test('decodes the escapes of double quotes', () => {
    assert.equal(
      one(String.raw`"\x41\u0416\U0001F600\n\t\\\"\/\_"`),
      'AЖ😀\n\t\\"/\u00A0'
    );
    for (const bad of [
      String.raw`"\q"`,
      String.raw`"\x4"`,
      String.raw`"\UFFFFFFFF"`,
      '"open'
    ])
      assert.equal(one(bad), 'Invalid YAML at line 1.', bad);
  });

  test('reads literal and folded blocks with every ending', () => {
    assert.deepEqual(
      one(
        'a: |',
        '  1.a',
        '    b',
        '',
        '  c',
        '',
        'b: |-',
        '  x',
        'c: |+',
        '  y',
        '',
        'd: |2-',
        '    z',
        'e: >',
        '  p',
        '  q',
        '',
        '  r',
        'f: end'
      ),
      [
        ['a', '1.a\n  b\n\nc\n'],
        ['b', 'x'],
        ['c', 'y\n\n'],
        ['d', '  z'],
        ['e', 'p q\nr\n'],
        ['f', 'end']
      ]
    );
  });

  test('an empty block is empty text', () => {
    assert.deepEqual(one('a: |', 'b: >-', 'c: |+', '', 'd: x'), [
      ['a', ''],
      ['b', ''],
      ['c', '\n'],
      ['d', 'x']
    ]);
  });

  test('accepts the text tags of old files and refuses any other tag', () => {
    assert.deepEqual(
      one(
        "a: !!python/unicode 'Shire, D.'",
        'b: [!!str 2007, !!python/str x]',
        'c: !!str'
      ),
      [
        ['a', 'Shire, D.'],
        ['b', ['2007', 'x']],
        ['c', '']
      ]
    );
    for (const tag of [
      '!!python/object/apply:os.system ["x"]',
      '!x y',
      '!!str [a]'
    ])
      assert.equal(one(`a: ${tag}`), 'Invalid YAML at line 1.', tag);
  });
});

describe('YAML documents', () => {
  test('separates documents and keeps the good ones beside a broken one', () => {
    assert.deepEqual(
      read(
        '\uFEFF# head\r\n---\r\na: 1\r\n---\r\nb: [\r\n---\r\n# none\r\n--- c\r\n...\r\n'
      ),
      [[['a', 1]], 'Invalid YAML at line 6.', 'c']
    );
  });

  test('keeps the last line break of a block before a marker', () => {
    assert.deepEqual(read('a: |+\n  x\n\n...\nb: |+\n  y\n---\nc: 1'), [
      [['a', 'x\n\n']],
      [['b', 'y\n']],
      [['c', 1]]
    ]);
  });

  test('names the line of a mistake', () => {
    for (const [source, line] of [
      ['a: 1\n b: 2', 2],
      ['a:\n  - x\n - y', 3],
      ['a: 1\n\tb: 2', 2],
      ['a: 1\nb', 2],
      ['? a\n: b', 1],
      ['a: *gone', 1],
      ['a: "x" y', 1],
      ['a: [x', 1],
      ['a: @x', 1]
    ] as const)
      assert.deepEqual(read(source), [`Invalid YAML at line ${line}.`], source);
  });

  test('limits nesting to 32 levels in every form', () => {
    const blocks = (count: number) =>
      Array.from({ length: count }, (_, i) => `${' '.repeat(i)}a:`).join('\n');
    assert.notEqual(
      one(`${'['.repeat(33)}${']'.repeat(33)}`),
      'Invalid YAML at line 1.'
    );
    assert.equal(
      one(`${'['.repeat(34)}${']'.repeat(34)}`),
      'Invalid YAML at line 1.'
    );
    assert.ok(Array.isArray(one(blocks(32))));
    assert.match(String(one(blocks(40))), /^Invalid YAML at line 3\d\.$/);
    for (const opener of ['[', '{', '- ', '&a ', '!!str '])
      assert.equal(
        one(opener.repeat(100_000)),
        'Invalid YAML at line 1.',
        opener
      );
  });
});
