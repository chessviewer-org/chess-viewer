import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { FAIRY_ATTRIBUTES, FAIRY_WALKS } from '@/lib/chess/fairyCatalogue';
import { MAX_COMPOSITION_LENGTH } from '@/lib/popeye/document/document';
import {
  isPopeye,
  parsePopeye,
  serializePopeye
} from '@/lib/popeye/document/index';
import {
  CONDITION_GRAMMAR,
  itemsText,
  keywordItems,
  OPTION_GRAMMAR,
  selectedKeywords,
  unknownKeyword
} from '@/lib/popeye/popeyeKeywords';
import {
  POPEYE_COLOURS,
  POPEYE_COMMANDS,
  POPEYE_CONDITION_TABLE,
  POPEYE_CONDITION_VARIANTS,
  POPEYE_EXTRA_CONDITIONS,
  POPEYE_OPTION_TABLE,
  POPEYE_PROBLEM_END,
  POPEYE_TWIN_END,
  POPEYE_TWINNINGS,
  popeyeCondition,
  popeyeLookup,
  popeyeOption
} from '@/lib/popeye/popeyeLanguage';

import { english, pieceCodes } from '@tests/support/popeyeSource';

describe('Popeye language', () => {
  describe('Popeye input language tables', () => {
    test('every table matches the published Popeye 4.103 source', () => {
      assert.deepEqual(POPEYE_COMMANDS, english('InitialTwinTokenString'));
      assert.deepEqual(POPEYE_PROBLEM_END, english('ProblemTokenString'));
      assert.deepEqual(POPEYE_TWIN_END, english('EndTwinTokenString'));
      assert.deepEqual(POPEYE_CONDITION_TABLE, english('CondString'));
      assert.deepEqual(POPEYE_EXTRA_CONDITIONS, english('ExtraCondString'));
      assert.deepEqual(POPEYE_OPTION_TABLE, english('OptString'));
      assert.deepEqual(POPEYE_COLOURS, english('ColourString'));
      assert.deepEqual(POPEYE_TWINNINGS, english('TwinningString'));
      assert.deepEqual(
        FAIRY_ATTRIBUTES.map((value) => value.toLowerCase()),
        english('PieSpString').map((value) => value.toLowerCase())
      );
      assert.deepEqual(
        POPEYE_CONDITION_VARIANTS.circe,
        english('CirceVariantTypeString')
      );
      assert.deepEqual(
        POPEYE_CONDITION_VARIANTS.sentinelles,
        english('SentinellesVariantTypeString')
      );
      assert.deepEqual(
        POPEYE_CONDITION_VARIANTS.grid,
        english('GridVariantTypeString')
      );
      assert.deepEqual(
        [...FAIRY_WALKS.map((walk) => walk.code)].sort(),
        pieceCodes().sort()
      );
    });

    test('abbreviations resolve exactly like GetUniqIndex', () => {
      assert.equal(popeyeLookup(POPEYE_CONDITION_TABLE, 'madr'), 'Madrasi');
      assert.equal(popeyeLookup(POPEYE_CONDITION_TABLE, 'CIRCE'), 'Circe');
      assert.equal(popeyeLookup(POPEYE_CONDITION_TABLE, 'Circ'), null);
      assert.equal(popeyeCondition('Maxi'), 'Maximummer');
      assert.equal(popeyeCondition('Ultra'), null);
      assert.equal(popeyeOption('Var'), 'Variations');
      assert.equal(popeyeOption('S'), null);
      assert.equal(popeyeOption('Nonexistent'), null);
    });
  });

  describe('Popeye condition and option lines', () => {
    test('parameters stay with the condition that consumes them', () => {
      assert.deepEqual(
        [
          ...selectedKeywords(
            'Madrasi RexInclusive Circe Rank',
            CONDITION_GRAMMAR
          )
        ],
        ['Madrasi', 'Circe']
      );
      assert.deepEqual(
        [
          ...selectedKeywords('PromOnly AM Q\nImitator d4e5', CONDITION_GRAMMAR)
        ],
        ['PromOnly', 'Imitator']
      );
      const items = keywordItems(
        'Madrasi RexInclusive Circe Mirror\nHole e4',
        CONDITION_GRAMMAR
      );
      assert.deepEqual(items, [
        { keyword: 'Madrasi', text: 'Madrasi RexInclusive' },
        { keyword: 'Circe', text: 'Circe Mirror' },
        { keyword: 'Hole', text: 'Hole e4' }
      ]);
      assert.equal(
        itemsText(items.filter(({ keyword }) => keyword !== 'Circe')),
        'Madrasi RexInclusive\nHole e4'
      );
      assert.deepEqual(keywordItems('Circ d4', CONDITION_GRAMMAR), [
        { keyword: null, text: 'Circ d4' }
      ]);
    });

    test('unknown or ambiguous leading keywords are reported by line', () => {
      assert.deepEqual(unknownKeyword('Circe\nCirc', CONDITION_GRAMMAR), {
        line: 2,
        token: 'Circ'
      });
      assert.equal(unknownKeyword('madr\nMaxi exact', CONDITION_GRAMMAR), null);
      assert.equal(
        unknownKeyword('Defence 1\nKeepMatingPiece Q', OPTION_GRAMMAR),
        null
      );
    });
  });

  describe('Popeye document syntax', () => {
    test('English abbreviations of commands, colours and attributes load', () => {
      const doc = parsePopeye(
        'Begi\nStip #1\nCond madr\nPiec Whit Roy Kf7 Qg6 Blac Kh8\nOpti SetP\nEndp'
      );
      assert.equal(doc.board[1]![5], 'w@K~Royal');
      assert.equal(doc.board[0]![7], 'k');
      assert.deepEqual(doc.commands, [
        { keyword: 'stipulation', value: '#1' },
        { keyword: 'condition', value: 'madr' },
        { keyword: 'option', value: 'SetP' }
      ]);
    });

    test('protocol, award, LaTeX and the initial game array are kept', () => {
      const doc = parsePopeye(
        'BeginProblem\nInitialGameArray\nAward 1st Prize\nProtocol out.txt\nLaTeX diagram.tex\nStipulation ser-#3\nEndProblem'
      );
      assert.equal(doc.board[7]![4], 'K');
      assert.equal(doc.board[0]![1], 'n');
      assert.equal(doc.board[6]![0], 'P');
      const text = serializePopeye(doc.board, doc);
      for (const line of [
        'award 1st Prize',
        'protocol out.txt',
        'latex diagram.tex',
        'stipulation ser-#3'
      ])
        assert.ok(text.includes(line), line);
    });

    test('rejects input a single diagram cannot represent', () => {
      assert.equal(isPopeye('AnfangProblem\nEndeProblem'), true);
      assert.equal(isPopeye('bnrqkbnr/8/8/8/8/8/8/8 w - - 0 1'), false);
      for (const [text, reason] of [
        [
          'BeginProblem\nStipulation #1\nPieces White Kf7\nNextProblem\nStipulation #1\nEndProblem',
          /several problems/
        ],
        [
          'BeginProblem\nPieces TotalInvisible Sa1\nEndProblem',
          /Total invisible/
        ],
        [
          'AnfangProblem\nSteine TotalUnsichtbar Sa1\nEndeProblem',
          /Total invisible/
        ],
        [
          'AnfangProblem\nForderung #1\nWeiteresProblem\nForderung #1\nEndeProblem',
          /several problems/
        ]
      ] as const)
        assert.throws(() => parsePopeye(text), reason);
    });

    test('names the exact structural problem of a malformed document', () => {
      const cases: Array<[string, string]> = [
        [
          'Stipulation #2\nEndProblem',
          'A Popeye diagram starts with BeginProblem and ends with EndProblem.'
        ],
        [
          'BeginProblem\nStipulation #2',
          'A Popeye diagram starts with BeginProblem and ends with EndProblem.'
        ],
        [
          'BeginProblem\nWhatever this is\nEndProblem',
          'Unknown Popeye line: Whatever this is.'
        ],
        [
          'BeginProblem\nRemark ChessViewerSymbols a1=wC=x\nEndProblem',
          'Invalid diagram symbol override.'
        ],
        [
          'BeginProblem\nRemark ChessViewerSymbols a1\nEndProblem',
          'Invalid diagram symbol override.'
        ],
        [
          'BeginProblem\nRemark ChessViewerSymbols __proto__=wC\nEndProblem',
          'Invalid square: __proto__.'
        ],
        [
          'BeginProblem\nInitialGameArray now\nEndProblem',
          'Invalid InitialGameArray command.'
        ],
        [
          'BeginProblem\nBeginProblem\nEndProblem',
          'Load one Popeye problem at a time.'
        ],
        ['BeginProblem extra\nEndProblem', 'Invalid BeginProblem command.'],
        [
          'BeginProblem\nEndProblem now\nEndProblem',
          'Invalid EndProblem command.'
        ],
        [
          'BeginProblem\nEndProblem\nStipulation #2\nEndProblem',
          'This input holds several problems. Use Import to choose one of them.'
        ]
      ];
      for (const [text, message] of cases)
        assert.throws(() => parsePopeye(text), { message }, text);
      assert.throws(
        () =>
          parsePopeye(
            `BeginProblem\nRemark ${'x'.repeat(MAX_COMPOSITION_LENGTH)}\nEndProblem`
          ),
        {
          message: 'The fairy composition is too long.'
        }
      );
    });

    test('keeps remarks, continuation lines and the saved FEN fields', () => {
      const doc = parsePopeye(
        'BeginProblem\nRemark ChessViewerFEN b - - 3 9\nRemark Plain note\nCondition Circe\n  Madrasi\nPieces White Ke1 Black Ke8\nEndProblem'
      );
      assert.equal(doc.fenMetadata, 'b - - 3 9');
      assert.deepEqual(doc.commands, [
        { keyword: 'remark', value: 'Plain note' },
        { keyword: 'condition', value: 'Circe Madrasi' }
      ]);
      assert.equal(doc.language, 'en');
    });

    test('keys diagram symbol overrides by lowercase square', () => {
      const doc = parsePopeye(
        'BeginProblem\nRemark ChessViewerSymbols A1=wC h8=bX90\nEndProblem'
      );
      assert.deepEqual(
        [...doc.symbols],
        [
          ['a1', 'wC'],
          ['h8', 'bX90']
        ]
      );
    });
  });
});
