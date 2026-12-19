import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { solutionLines } from '@/lib/engines/popeye/output';
import { parsePopeye, serializePopeye } from '@/lib/popeye/document/index';
import {
  popeyeLanguage,
  popeyeProblems,
  translatePopeye
} from '@/lib/popeye/translation/index';
import { POPEYE_FOREIGN_TABLES } from '@/lib/popeye/translation/languages/index';

import { solvePopeye } from '@tests/support/popeye';
import { isWalkCode, pieceSlots, table } from '@tests/support/popeyeSource';

describe('Popeye translation', () => {
  const VARIANT_TABLES = {
    circe: 'CirceVariantTypeString',
    anticirce: 'AntiCirceVariantTypeString',
    lettered: 'ConditionLetteredVariantTypeString',
    numbered: 'ConditionNumberedVariantTypeString',
    sentinelles: 'SentinellesVariantTypeString',
    grid: 'GridVariantTypeString',
    kobul: 'KobulVariantTypeString',
    koeko: 'KoekoVariantTypeString',
    vaulting: 'VaultingVariantTypeString',
    mummer: 'mummer_strictness_string',
    breton: 'BretonVariantTypeString',
    cast: 'CASTVariantTypeString',
    takeMake: 'TakeMakeVariantTypeString'
  } as const;

  const ENGLISH = [
    'BeginProblem',
    'Author Mustermann, Max',
    'Stipulation h#2',
    'Condition Madrasi Circe Mirror',
    'Condition PromOnly Q R',
    'Option SetPlay',
    'Pieces White Kd1 Qd4 Gg3 Black Kd8 Sb8 Neutral Be5',
    'Twin move d4 d5 condition Madrasi',
    'EndProblem'
  ].join('\n');

  const GERMAN = [
    'AnfangProblem',
    'Autor Mustermann, Max',
    'Forderung h#2',
    'Bedingung Madrasi Circe Spiegel',
    'Bedingung UWnur D T',
    'Option Satzspiel',
    'Steine Weiss Kd1 Dd4 Gg3 Schwarz Kd8 Sb8 Neutral Le5',
    'Zwilling versetze d4 d5 Bedingung Madrasi',
    'EndeProblem'
  ].join('\n');

  const lowerCommands = (source: string) =>
    parsePopeye(source).commands.map(({ keyword, value }) => [
      keyword,
      value.toLowerCase()
    ]);

  describe('German and French Popeye tables', () => {
    test('match the published Popeye 4.103 source', () => {
      const englishSlots = pieceSlots('English');
      for (const [language, name] of [
        ['fr', 'French'],
        ['de', 'German']
      ] as const) {
        const tables = POPEYE_FOREIGN_TABLES[language];
        assert.deepEqual([tables.begin], table('GlobalTokenString', language));
        assert.deepEqual(
          tables.commands,
          table('InitialTwinTokenString', language).filter(
            (word) => word !== '\n'
          )
        );
        for (const [key, name] of [
          ['problemEnd', 'ProblemTokenString'],
          ['twinEnd', 'EndTwinTokenString'],
          ['colours', 'ColourString'],
          ['attributes', 'PieSpString'],
          ['conditions', 'CondString'],
          ['extraConditions', 'ExtraCondString'],
          ['options', 'OptString'],
          ['twinnings', 'TwinningString']
        ] as const)
          assert.deepEqual(tables[key], table(name, language), key);
        for (const [kind, name] of Object.entries(VARIANT_TABLES))
          assert.deepEqual(
            tables.variants[kind],
            table(name, language).filter(Boolean),
            kind
          );
        const walks = Object.fromEntries(
          pieceSlots(name)
            .map((code, index) => [code, englishSlots[index]!])
            .filter(([code]) => isWalkCode(code!))
        );
        assert.deepEqual(tables.walks, walks);
      }
    });
  });

  describe('German and French Popeye input', () => {
    test('a German problem reads like its English original', () => {
      const doc = parsePopeye(GERMAN);
      assert.equal(doc.language, 'de');
      assert.deepEqual(doc.board, parsePopeye(ENGLISH).board);
      assert.deepEqual(lowerCommands(GERMAN), lowerCommands(ENGLISH));
    });

    test('a French problem translates piece letters and Forsyth', () => {
      const doc = parsePopeye(
        'DebutProbleme\nenonce #2\npieces blanc Rh1 Dd1 Ca3 noir Ra8\nforsyth 8/8/8/8/8/8/8/1t6\nFinProbleme'
      );
      assert.equal(doc.board[7]![7], 'K');
      assert.equal(doc.board[7]![3], 'Q');
      assert.equal(doc.board[5]![0], 'N');
      assert.equal(doc.board[0]![0], 'k');
      assert.equal(doc.board[7]![1], 'r');
      assert.deepEqual(doc.commands, [{ keyword: 'stipulation', value: '#2' }]);
    });

    test('native abbreviations follow Popeye and English input is untouched', () => {
      assert.equal(
        translatePopeye('Anfa\nFord #1\nSte Wei Kf7\nEndeP'),
        'beginproblem\nstipulation #1\npieces White Kf7\nendproblem'
      );
      assert.equal(translatePopeye(ENGLISH), ENGLISH);
      assert.equal(popeyeLanguage(ENGLISH), 'en');
      assert.equal(popeyeLanguage('8/8/8/8/8/8/8/8 w - - 0 1'), null);
    });

    test('words outside the native tables are passed on unchanged', () => {
      assert.equal(
        translatePopeye('AnfangProblem\nBedingung Unbekannt\nEndeProblem'),
        'beginproblem\ncondition Unbekannt\nendproblem'
      );
    });

    test('walk lists, circe variants, options, Forsyth pairs and twins translate both ways', () => {
      const english =
        'beginproblem\ncondition Circe Parrain PromOnly GR N Football GR Madrasi\noption NoBoard\npieces White Ke1 Black Ke8\nforsyth 8/8/8/8/8/8/8/.gr7\ntwin condition Circe mirror stipulation #2\nendproblem';
      const french = translatePopeye(english, 'fr');
      assert.equal(
        french,
        'DebutProbleme\ncondition Circe Parrain PromSeul GN N Football GN Madrasi\noption SansEchiquier\npieces Blanc Re1 Noir Re8\nForsyth 8/8/8/8/8/8/8/.gn7\njumeau condition Circe miroir enonce #2\nFinProbleme'
      );
      assert.equal(
        translatePopeye(french),
        english.replace('forsyth', 'Forsyth')
      );
      const german = translatePopeye(english, 'de');
      assert.match(german, /^Bedingung Circe Parrain UWnur /m);
      assert.equal(
        translatePopeye(german),
        english.replace('forsyth', 'Forsyth')
      );
    });

    test('a German problem is saved in German and reads back the same', () => {
      const doc = parsePopeye(GERMAN);
      const saved = serializePopeye(doc.board, doc);
      assert.match(saved, /^AnfangProblem\n/);
      assert.match(saved, /\nBedingung Madrasi Circe Spiegel\n/);
      assert.match(saved, /\nSteine Weiss .*Dd4/);
      assert.match(saved, /\nZwilling versetze d4 d5 Bedingung Madrasi\n/);
      assert.match(saved, /\nEndeProblem$/);
      const reread = parsePopeye(saved);
      assert.deepEqual(reread.board, doc.board);
      assert.deepEqual(reread.commands, doc.commands);
      assert.equal(reread.language, 'de');
    });
  });

  describe('Popeye collections', () => {
    test('NextProblem splits a file into problems in its own language', () => {
      const problems = popeyeProblems(
        'AnfangProblem\nForderung #2\nSteine Weiss Kd1 Schwarz Kd8\nWeiteresProblem\nForderung h#2\nSteine Weiss Ka1 Schwarz Kh8\nEndeProblem'
      );
      assert.equal(problems.length, 2);
      assert.deepEqual(
        problems.map((problem) => parsePopeye(problem).commands),
        [
          [{ keyword: 'stipulation', value: '#2' }],
          [{ keyword: 'stipulation', value: 'h#2' }]
        ]
      );
      assert.ok(
        problems.every((problem) => problem.startsWith('AnfangProblem'))
      );
    });

    test('consecutive BeginProblem blocks and single problems are kept', () => {
      const single =
        'BeginProblem\nStipulation #2\nPieces White Kd1\nEndProblem';
      assert.deepEqual(popeyeProblems(`  ${single}\n`), [single]);
      assert.equal(popeyeProblems(`${single}\n\n${single}`).length, 2);
      assert.deepEqual(popeyeProblems('8/8/8/8/8/8/8/8 w - - 0 1'), []);
    });

    test('a collection pasted into the editor points to Import', () => {
      assert.throws(
        () =>
          parsePopeye(
            'BeginProblem\nStipulation #1\nNextProblem\nStipulation #1\nEndProblem'
          ),
        /Use Import to choose one/
      );
    });
  });
});

describe('Popeye twins', () => {
  const TWINS = [
    'BeginProblem',
    'Stipulation #1',
    'Pieces White Kb6 Qd1 Black Ka8',
    'Option NoBoard',
    'Twin move d1 c1',
    'Twin continued move c1 h1',
    'EndProblem'
  ].join('\n');

  test('each solution carries the twin Popeye printed above it', async () => {
    const { output, moves } = await solvePopeye(TWINS);
    const solutions = solutionLines(output, moves);
    assert.deepEqual(
      solutions.map(({ twin, key, moves }) => [twin, key, moves.length]),
      [
        ['a)', '1.Qd1-d8 # !', 1],
        ['b) wQd1-->c1', '1.Qc1-c8 # !', 1]
      ]
    );
  });

  test('problems without twins have no twin label', () => {
    const solutions = solutionLines('   1.Qd1-d8 # !\n');
    assert.deepEqual(
      solutions.map(({ twin, key }) => [twin, key]),
      [[undefined, '1.Qd1-d8 # !']]
    );
  });
});
