import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STARTING_FEN } from '@chessviewer-org/chess-viewer';

import { type AnalysisState, PopeyeClient } from '@/engines/popeye/client';
import { buildAnalysisInput } from '@/engines/popeye/input';
import {
  buildMoveInput,
  matchingMoves,
  type PreviousMove
} from '@/engines/popeye/moves';
import {
  analysisProblemError,
  decodePreviewMove,
  solutionLines
} from '@/engines/popeye/output';
import {
  analysisSettings,
  DEFAULT_ANALYSIS_SETTINGS
} from '@/engines/popeye/settings';
import { generatePositionPreview } from '@/pages/LatexPage/utils/fairyPreview';
import {
  createPosition,
  parseBulkInput,
  sanitizeProject
} from '@/pages/LatexPage/utils/latexProject';
import {
  FAIRY_ATTRIBUTES,
  FAIRY_WALKS
} from '@/shared/constants/fairyCatalogue';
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
} from '@/shared/constants/popeyeLanguage';
import { POPEYE_FOREIGN_TABLES } from '@/shared/constants/popeyeTranslations/index';
import { positionPieceCounts } from '@/shared/utils/boardCells';
import {
  compositionCaption,
  compositionCaptionLayout
} from '@/shared/utils/compositionCaption';
import { namedCell, parseNamedCell } from '@/shared/utils/fairyCells';
import {
  fairyDiagramPieces,
  generatePositionLatex
} from '@/shared/utils/fairyLatex';
import {
  normalizePositionFEN,
  parseFEN,
  positionContext,
  serializePosition,
  validateFEN
} from '@/shared/utils/fenParser';
import { getPieceKey, piecePath } from '@/shared/utils/pieceUtils';
import {
  isPopeye,
  parsePopeye,
  popeyeStipulation,
  serializePopeye
} from '@/shared/utils/popeye/index';
import {
  CONDITION_GRAMMAR,
  itemsText,
  keywordItems,
  OPTION_GRAMMAR,
  selectedKeywords,
  unknownKeyword
} from '@/shared/utils/popeyeKeywords';
import {
  popeyeLanguage,
  popeyeProblems,
  translatePopeye
} from '@/shared/utils/popeyeTranslation/index';

import { solvePopeye } from './support/popeye';
import { POPEYE_PROBLEMS } from './support/popeyeProblems';
import {
  english,
  isWalkCode,
  pieceCodes,
  pieceSlots,
  table
} from './support/popeyeSource';
import { pieceSetGlyphs } from './support/previewGlyphs';

describe('Popeye notation', () => {
  const SOURCE = `BeginProblem
Author A. Composer
Stipulation h#2
Condition Circe
Pieces White Ke1 Ge4
Pieces Black Ke8 Ne5
Pieces Neutral PAa4
EndProblem`;

  describe('Popeye composition notation', () => {
    test('the last stipulation takes effect across plain and structured commands', () => {
      for (const [declarations, expected] of [
        [
          'Stipulation #2\nStipulation h#3',
          { keyword: 'stipulation', value: 'h#3' }
        ],
        [
          'Stipulation #2\nSStipulation h#3',
          { keyword: 'sstipulation', value: 'h#3' }
        ],
        [
          'SStipulation h#3\nStipulation #2',
          { keyword: 'stipulation', value: '#2' }
        ]
      ] as const) {
        const source = `BeginProblem\n${declarations}\nCondition Circe\nPieces White Ka1\nEndProblem`;
        const document = parsePopeye(source);
        assert.deepEqual(popeyeStipulation(document.commands), expected);
        assert.deepEqual(
          popeyeStipulation(
            parsePopeye(serializePopeye(document.board, document)).commands
          ),
          expected
        );
      }
      assert.equal(popeyeStipulation([]), undefined);
    });

    test('uses Popeye N for nightrider and S for orthodox knight', () => {
      const board = parseFEN(SOURCE);
      assert.equal(board[4]?.[4], 'w@G');
      assert.equal(board[3]?.[4], 'b@N');
      assert.equal(board[4]?.[0], 'n@PA');
      const knight = parseFEN('BeginProblem Pieces White Sc3 EndProblem');
      assert.equal(knight[5]?.[2], 'N');
      assert.ok(validateFEN(SOURCE));
      assert.deepEqual(parseFEN(normalizePositionFEN(SOURCE)), board);
      assert.match(normalizePositionFEN(SOURCE), /condition Circe/);
    });
    test('every catalogue walk and attribute retains identity across saving', () => {
      for (const color of ['w', 'b', 'n'] as const) {
        for (const walk of FAIRY_WALKS) {
          const cell = namedCell(color, walk.code);
          const board = Array.from({ length: 8 }, () =>
            Array<string>(8).fill('')
          );
          board[3]![3] = cell;
          const source = serializePopeye(board);
          assert.equal(parseFEN(source)[3]?.[3], cell, `${color} ${walk.code}`);
          assert.ok(getPieceKey(cell), walk.code);
          assert.ok(piecePath('cburnett', cell), walk.code);
        }
        for (const attribute of FAIRY_ATTRIBUTES) {
          const cell = namedCell(color, 'G', [attribute]);
          const source = `BeginProblem\nPieces ${{ w: 'White', b: 'Black', n: 'Neutral' }[color]} ${attribute} Ge4\nEndProblem`;
          assert.equal(parseFEN(source)[4]?.[4], cell);
          assert.equal(parseNamedCell(cell)?.attributes[0], attribute);
        }
      }
    });
    test('reads official Forsyth examples, optional rank separators and neutral prefixes', () => {
      assert.ok(validateFEN('BeginProblem\nForsyth 48/5gPp/5K1k\nEndProblem'));
      const mach = parseFEN(
        'BeginProblem\nForsyth 1.PA6/8/1Q2.ma3/8/k1.pa.pa4/8/1P1K\nEndProblem'
      );
      assert.equal(mach[0]?.[1], 'w@PA');
      assert.equal(mach[2]?.[4], 'b@MA');
      assert.equal(mach[6]?.[3], 'K');
      const neutral = parseFEN('BeginProblem\nForsyth =.li63\nEndProblem');
      assert.equal(neutral[0]?.[0], 'n@LI');
    });
    test('Popeye option values are not split into standalone commands', () => {
      const source =
        'BeginProblem\nStipulation #1\nOption HalfDuplex NoCastling h1a1h8a8\nPieces White Kf7 Qg6\nPieces Black Kh8\nEndProblem';
      const document = parsePopeye(source);
      assert.deepEqual(
        document.commands.find((command) => command.keyword === 'option'),
        { keyword: 'option', value: 'HalfDuplex NoCastling h1a1h8a8' }
      );
      assert.match(
        serializePopeye(document.board, document),
        /option HalfDuplex NoCastling h1a1h8a8/
      );
      assert.equal(
        document.commands.some((command) => command.keyword === 'halfduplex'),
        false
      );
    });
    test('the initial board is written before twin and zero-position changes', () => {
      for (const command of ['Twin Move g6 g5', 'ZeroPosition Move g6 g5']) {
        const source = `BeginProblem\nStipulation #1\nPieces White Kf7 Qg6\nPieces Black Kh8\n${command}\nEndProblem`;
        const doc = parsePopeye(source);
        const output = serializePopeye(doc.board, doc);
        assert.ok(
          output.indexOf('Pieces Black Kh8') <
            output.indexOf(command.toLowerCase().split(' ')[0]!)
        );
        assert.deepEqual(parsePopeye(output).board, doc.board);
      }
    });
    test('mixing visual symbols and real walks preserves both and FEN fields', () => {
      const board = parseFEN(SOURCE);
      board[2]![2] = 'nB90';
      const context = {
        ...positionContext(SOURCE),
        fenMetadata: 'b - - 12 34'
      };
      const source = serializePosition(board, context);
      assert.deepEqual(parseFEN(source), board);
      assert.equal(positionContext(source).fenMetadata, 'b - - 12 34');
      assert.match(source, /ChessViewerSymbols c6=nB90/);
      assert.equal(
        positionContext(source).commands?.find(
          (c) => c.keyword === 'stipulation'
        )?.value,
        'h#2'
      );
    });

    test('round trips geometric diagram marks without inventing Popeye piece walks', () => {
      const board = parseFEN(SOURCE);
      board[0]![0] = 'wC';
      board[0]![1] = 'bX90';
      board[0]![2] = 'nS180';
      board[0]![3] = 'nT270';
      board[0]![5] = 'wA90';
      board[0]![6] = 'nD';
      const source = serializePosition(board, positionContext(SOURCE));
      assert.equal(validateFEN(source), true);
      assert.deepEqual(parseFEN(source), board);
      assert.match(
        source,
        /Remark ChessViewerSymbols a8=wC b8=bX90 c8=nS180 d8=nT270 f8=wA90 g8=nD/
      );
      assert.deepEqual(parsePopeye(source).board, parsePopeye(SOURCE).board);
      assert.equal(
        positionContext(source).commands?.some((command) =>
          /imitator/i.test(command.value)
        ),
        false
      );
      assert.equal(
        validateFEN(
          'BeginProblem\nPieces White Ka1\nRemark ChessViewerSymbols a1=wC\nEndProblem'
        ),
        false
      );
      assert.equal(
        validateFEN(
          'BeginProblem\nRemark ChessViewerSymbols a1=wZ\nEndProblem'
        ),
        false
      );
    });

    test('diagram-only asterisk and dame cannot replace a Popeye piece', () => {
      for (const marker of ['wA', 'nD']) {
        const source = `BeginProblem\nPieces White Ka1\nRemark ChessViewerSymbols a1=${marker}\nEndProblem`;
        assert.equal(validateFEN(source), false, marker);
        assert.throws(
          () => parseFEN(source),
          /diagram marker cannot replace a piece/,
          marker
        );
      }
    });

    test('an Orphan uses a circle glyph while retaining its real walk and piece count', () => {
      const source = 'BeginProblem\nPieces White Oa1\nEndProblem';
      const board = parseFEN(source);
      assert.equal(board[7]?.[0], 'w@O');
      assert.equal(getPieceKey('w@O'), 'wC');
      assert.deepEqual(positionPieceCounts(board), {
        white: 1,
        black: 0,
        neutral: 0
      });
      assert.match(serializePopeye(board), /Pieces White Oa1/);
      assert.doesNotMatch(serializePopeye(board), /ChessViewerSymbols/);
    });
    test('rejects malformed and overlapping input instead of silently losing it', () => {
      for (const source of [
        'BeginProblem\nBeginProblem\nEndProblem',
        'BeginProblem\nEndProblem\nPieces White Ka1\nEndProblem',
        'BeginProblem\nPieces White Ge9\nEndProblem',
        'BeginProblem\nPieces White Unknowna1\nEndProblem',
        'BeginProblem\nPieces White Ga1 Black Na1\nEndProblem',
        'BeginProblem\nForsyth 65\nEndProblem',
        'BeginProblem\nPieces White G\nEndProblem'
      ])
        assert.equal(validateFEN(source), false, source);
    });
    test('keeps metadata and twins as text and outputs a composition legend', () => {
      const source = SOURCE.replace(
        'EndProblem',
        'Twin b) move e4 e3\nEndProblem'
      );
      assert.equal(parsePopeye(source).commands.at(-1)?.value, 'b) move e4 e3');
      const lines = compositionCaption(source);
      assert.ok(lines.some((line) => line.includes('Grasshopper (G): e4')));
      assert.ok(lines.some((line) => line.includes('Circe')));
      assert.ok(lines.some((line) => line.includes('Twin: b) move')));
      assert.ok(lines.includes('h#2 (2+2+1)'));
      const layout = compositionCaptionLayout(source, 800);
      assert.ok(layout.height > 0);
      assert.ok(layout.lines.every((line) => line.length <= 54));
    });
    test('parses a maximum-length remark in linear time', () => {
      const head = 'BeginProblem\nRemark ';
      const tail = '\nPieces White Ke1 Black Ke8\nEndProblem';
      const source = `${head}${'x'.repeat(32_000)}${tail}`;
      const started = performance.now();
      const { board } = parsePopeye(source);
      assert.deepEqual([board[0]?.[4], board[7]?.[4]], ['k', 'K']);
      assert.ok(performance.now() - started < 1000);
    });

    test('LaTeX remark adds only what the diagram fields do not already print', () => {
      const output = generatePositionLatex({
        positions: [{ fen: SOURCE, condition: 'Circe', stipulation: 'h#2' }],
        latexPackage: 'diagram'
      });
      assert.equal((output.match(/Circe/g) ?? []).length, 1);
      assert.match(output, /\\condition\{Circe\}/);
      assert.doesNotMatch(output, /\\remark\{[^}]*h\\#2/);
      assert.match(output, /\\remark\{[^}]*Grasshopper \(G\): e4/);
    });
    test('LaTeX draws a walk without a glyph as a free turned piece named in the remark', () => {
      const source = SOURCE.replace('Ge4', 'Ge4 NAf4');
      const pieces = fairyDiagramPieces(source);
      assert.match(pieces, /wDUe4/);
      assert.match(pieces, /sSUe5/);
      assert.match(pieces, /w[KDTLSB][RUL]f4/);
      assert.doesNotMatch(pieces, /fieldtext/);
      const output = generatePositionLatex({
        positions: [{ fen: source }],
        latexPackage: 'diagram'
      });
      assert.match(output, /\\pieces/);
      assert.match(output, /Circe/);
      assert.match(output, /Grasshopper/);
      assert.match(output, /Nao \(NA\): f4/);
      assert.doesNotMatch(output, /\\fen\[/);
      const svg = generatePositionPreview(
        { fen: source },
        pieceSetGlyphs('cburnett')
      );
      assert.doesNotMatch(svg, />NA<\/text>/);
      assert.equal(
        svg.match(/rotate\((?:90|180|270) 22\.5 22\.5\)/g)?.length,
        4
      );
    });
    test('studio preserves full compositions through multiline import and persistence', () => {
      const source = SOURCE.replace(
        'EndProblem',
        `Remark ${'Long text '.repeat(90)}\nEndProblem`
      );
      const positions = parseBulkInput(`${source}\n${SOURCE}`);
      assert.equal(positions.length, 2);
      assert.equal(positions[0]?.author, 'A. Composer');
      assert.equal(positions[0]?.stipulation, 'h#2');
      assert.equal(positions[0]?.remark, '');
      assert.match(positions[0]!.fen, /remark (Long text ){89}Long text/i);
      assert.doesNotMatch(positions[0]!.fen, /author|stipulation/i);
      assert.match(positions[0]!.fen, /condition Circe/i);
      assert.equal(positions[1]?.author, 'A. Composer');
      const position = createPosition(source);
      assert.equal(
        sanitizeProject({ positions: [position], selectedId: position.id })
          .positions[0]?.fen,
        source
      );
    });
  });
});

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
  });
});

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

describe('Popeye move generation', () => {
  const diagram = (condition: string, black = 'Sb2') =>
    `BeginProblem\nStipulation #2\nPieces White Kh1 Ra2\nPieces Black Kh8 ${black}\nCondition ${condition}\nEndProblem`;

  const run = async (input: string, previous?: PreviousMove) =>
    (await solvePopeye(input, previous)).moves;

  test('Circe animates the capture and rebirth from native piece identities', async () => {
    const source = diagram('Circe');
    const moves = await run(buildMoveInput(source, 'w'));
    const [capture] = matchingMoves(moves, 48, 49);
    assert.ok(capture);
    assert.equal(capture.text, 'Ra2*b2[+bSb8]');
    assert.equal(capture.board[6]![0], '');
    assert.equal(capture.board[6]![1], 'R');
    assert.equal(capture.board[0]![1], 'n');
    assert.deepEqual(capture.animation?.before, parseFEN(source));
    assert.deepEqual(
      capture.animation?.motions.map(({ piece, path, removed }) => ({
        piece,
        path,
        removed
      })),
      [
        { piece: 'n', path: [49, 1], removed: false },
        { piece: 'R', path: [48, 49], removed: false }
      ]
    );
  });

  test('AntiCirce keeps the capture square and the capturer rebirth as two stages', async () => {
    const source = diagram('AntiCirce');
    const [capture] = matchingMoves(
      await run(buildMoveInput(source, 'w')),
      48,
      49
    );
    assert.ok(capture);
    assert.equal(capture.text, 'Ra2*b2[wRb2->a1]');
    assert.equal(capture.board[6]![1], '');
    assert.equal(capture.board[7]![0], 'R');
    assert.deepEqual(capture.animation?.before, parseFEN(source));
    assert.deepEqual(
      capture.animation?.motions.map(({ piece, path, removed }) => ({
        piece,
        path,
        removed
      })),
      [
        { piece: 'n', path: [49], removed: true },
        { piece: 'R', path: [48, 49, 56], removed: false }
      ]
    );
  });

  test('Take & Make exposes all legal second stages without choosing one silently', async () => {
    const source = diagram('Take&MakeChess');
    const moves = await run(buildMoveInput(source, 'w'));
    const choices = matchingMoves(moves, 48, 49);
    assert.deepEqual(
      choices.map((move) => move.text),
      ['Ra2*b2-d1', 'Ra2*b2-d3', 'Ra2*b2-c4', 'Ra2*b2-a4']
    );
    const [selected] = matchingMoves(moves, 48, 34);
    assert.ok(selected);
    assert.equal(selected.text, 'Ra2*b2-c4');
    assert.deepEqual(selected.animation?.before, parseFEN(source));
    assert.deepEqual(
      selected.animation?.motions.find(({ piece }) => piece === 'R')?.path,
      [48, 49, 34]
    );
    assert.equal(selected.board[4]![2], 'R');
    assert.equal(selected.board[6]![1], '');
  });

  test('Messigny offers capture and swap separately and animates both exchanged units', async () => {
    const source = diagram('MessignyChess', 'Rb2');
    const choices = matchingMoves(
      await run(buildMoveInput(source, 'w')),
      48,
      49
    );
    assert.deepEqual(
      choices.map((move) => move.text),
      ['Ra2<->Rb2', 'Ra2*b2']
    );
    const swap = choices[0]!;
    assert.ok(swap.intent.exchange);
    assert.equal(swap.board[6]![0], 'r');
    assert.equal(swap.board[6]![1], 'R');
    assert.deepEqual(swap.animation?.before, parseFEN(source));
    assert.deepEqual(
      swap.animation?.motions.map(({ piece, path }) => ({ piece, path })),
      [
        { piece: 'r', path: [49, 48] },
        { piece: 'R', path: [48, 49] }
      ]
    );
  });

  test('native synchron and antisynchron restrictions retain the preceding vector for both sides', async () => {
    for (const [condition, side, expected] of [
      ['WhiteSynchronMover', 'w', ['Kh1-h2', 'Ra2-a3']],
      ['WhiteAntiSynchronMover', 'w', ['Ra2-a1']],
      ['BlackSynchronMover', 'b', ['Rb7-b8']]
    ] as const) {
      const input = buildMoveInput(diagram(condition, 'Rb7'), side);
      const unrestricted = await run(input);
      assert.ok(unrestricted.length > expected.length);
      const restricted = await run(input, { from: 56, to: 48 });
      assert.deepEqual(
        restricted.map((move) => move.text),
        expected
      );
      assert.ok(
        restricted.every((move) => move.animation?.motions.length === 1),
        'A synchron restriction must not invent simultaneous partner motion'
      );
    }
  });

  test('Exchange Place is solved as a goal with a sequence, not an opponent swap command', async () => {
    const source =
      'BeginProblem\nStipulation h<>3\nPieces White Kh1 Qa1 Qb2\nPieces Black Kh8\nOption NoBoard MaxSolutions 1 Variation\nEndProblem';
    const moves = await run(source);
    assert.equal(moves.length, 6);
    assert.ok(moves.every((move) => !move.intent.exchange));
    const white = moves.filter((move) => move.text.startsWith('Q'));
    assert.deepEqual(
      white.map((move) => [move.intent.from, move.intent.to]),
      [
        [56, 40],
        [49, 56],
        [40, 49]
      ]
    );
    assert.ok(white.every((move) => move.animation?.motions.length === 1));
  });

  test('manual move generation preserves rules but drops search limits, twins and analysis-only play', () => {
    const input = buildMoveInput(
      diagram('Circe').replace(
        'EndProblem',
        'Option MaxSolutions 1 MaxTime 1 Variation SetPlay Duplex\nTwin Move a2 a3\nEndProblem'
      ),
      'b'
    );
    assert.match(input, /condition Circe/i);
    assert.match(input, /stipulation ~1/i);
    assert.match(input, /NoBoard HalfDuplex/);
    assert.doesNotMatch(
      input,
      /MaxSolutions|MaxTime|Variation|SetPlay|\btwin\b/i
    );
    assert.equal(matchingMoves([], 48, 49).length, 0);
  });
});

describe('Popeye analysis', () => {
  const neutral = '7k/5K2/6Q1/8/8/8/-P7/8 w - - 0 1';

  test('ordinary editor cells and neutral units produce real Popeye declarations', () => {
    const standard = buildAnalysisInput(
      STARTING_FEN,
      '#2',
      DEFAULT_ANALYSIS_SETTINGS
    );
    assert.match(standard, /Pieces White.*Ke1/);
    assert.match(standard, /Sb1/);
    const input = buildAnalysisInput(neutral, '#1', DEFAULT_ANALYSIS_SETTINGS);
    assert.match(input, /Pieces Neutral Pa2/);
    assert.match(input, /MaxSolutions 3 Variation/);
    assert.doesNotMatch(input, /MaxTime/);
  });

  test('diagram rotations are never silently solved as orthodox pieces', () => {
    assert.throws(
      () =>
        buildAnalysisInput(
          '7k/5K2/6*2Q1/8/8/8/8/8 w - - 0 1',
          '#1',
          DEFAULT_ANALYSIS_SETTINGS
        ),
      /named fairy pieces/
    );
  });

  test('refuses to send asterisk and dame to Popeye as either FFEN or diagram remarks', () => {
    for (const [rank, marker] of [
      ['A7', 'wA'],
      ['-D7', 'nD']
    ]) {
      for (const source of [
        `7k/5K2/6Q1/${rank}/8/8/8/8 w - - 0 1`,
        `BeginProblem\nPieces White Kf7 Qg6 Black Kh8\nRemark ChessViewerSymbols a5=${marker}\nEndProblem`
      ]) {
        assert.equal(validateFEN(source), true, source);
        assert.throws(
          () => buildAnalysisInput(source, '#1', DEFAULT_ANALYSIS_SETTINGS),
          /markers do not define movement rules/,
          source
        );
      }
    }
  });

  test('named fairy conditions and structured stipulations survive engine input', () => {
    const original =
      'BeginProblem\nSStipulation h#2\nCondition Circe\nPieces White Kf7 Gg6\nPieces Black Kh8\nOption NoCastling h1\nEndProblem';
    const input = buildAnalysisInput(original, 'h#3', {
      ...DEFAULT_ANALYSIS_SETTINGS,
      threats: false
    });
    assert.match(input, /sstipulation h#3/i);
    assert.match(input, /condition Circe/i);
    assert.match(input, /Gg6/);
    assert.match(input, /NoCastling h1/);
    assert.match(input, /NoThreat/);
    assert.equal((input.match(/sstipulation/gi) ?? []).length, 1);
  });

  test('ordinary FEN castling and en passant rights are carried into Popeye', () => {
    const input = buildAnalysisInput(
      '7k/8/8/8/8/8/8/K7 b Kq e3 0 1',
      '#2',
      DEFAULT_ANALYSIS_SETTINGS
    );
    assert.match(input, /NoCastling a1h8/);
    assert.match(input, /EnPassant e2e3e4/);
    assert.doesNotMatch(input, /NoCastling[^\n]*h1/);
  });

  test('invalid positions and multiline stipulations are rejected before starting an engine', () => {
    assert.throws(
      () => buildAnalysisInput('bad input', '#2', DEFAULT_ANALYSIS_SETTINGS),
      /valid position/
    );
    assert.throws(
      () =>
        buildAnalysisInput(
          neutral,
          '#1\nEndProblem',
          DEFAULT_ANALYSIS_SETTINGS
        ),
      /one line/
    );
  });

  test('saved settings cannot request arbitrary memory or unbounded search time', () => {
    assert.deepEqual(
      analysisSettings({
        seconds: Infinity,
        memoryMb: 4096,
        solutions: -1,
        variations: 'yes'
      }),
      DEFAULT_ANALYSIS_SETTINGS
    );
    assert.equal(
      analysisSettings({
        solutions: 10,
        memoryMb: 128,
        seconds: 5,
        threats: false
      }).threats,
      false
    );
  });

  test('defensive continuations stay under their key instead of counting as separate solutions', () => {
    const parsed = solutionLines(
      'Popeye WASM-32Bit v4.103\n   1.Qg6-h5 !\n      1...Kh8-g8\n         2.Qh5-g6 #\n   1.Qg6-g7 # !\nPartial solution Time = 0.018 s'
    );
    assert.equal(parsed.length, 2);
    assert.deepEqual(
      parsed[0]?.variations.map((variation) => variation.text.trimStart()),
      ['1...Kh8-g8', '2.Qh5-g6 #']
    );
    assert.equal(parsed[1]?.variations.length, 0);
    assert.equal(
      analysisProblemError('both sides need a king\nsolution finished.'),
      'both sides need a king'
    );
    assert.equal(
      analysisProblemError('solution finished. Time = 0.1 s'),
      undefined
    );
  });

  class FakeWorker {
    onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
    onerror: ((event: ErrorEvent) => void) | null = null;
    terminated = false;
    messages: unknown[] = [];
    postMessage(value: unknown) {
      this.messages.push(value);
    }
    terminate() {
      this.terminated = true;
    }
    emit(value: unknown) {
      this.onmessage?.({ data: value } as MessageEvent<unknown>);
    }
  }

  function session() {
    const workers: FakeWorker[] = [];
    const states: AnalysisState[] = [];
    const client = new PopeyeClient(
      (state) => states.push(state),
      () => {
        const worker = new FakeWorker();
        workers.push(worker);
        return worker as unknown as Worker;
      }
    );
    return { client, workers, states };
  }

  test('replacing a position terminates its worker and ignores late messages', () => {
    const { client, workers, states } = session();
    try {
      client.start('first', DEFAULT_ANALYSIS_SETTINGS);
      workers[0]!.emit({ type: 'ready' });
      workers[0]!.emit({ type: 'output', text: 'old output' });
      client.start('second', DEFAULT_ANALYSIS_SETTINGS);
      assert.ok(workers[0]!.terminated);
      workers[0]!.emit({ type: 'output', text: 'stale result' });
      workers[0]!.emit({ type: 'done' });
      assert.equal(states.at(-1)?.status, 'loading');
      assert.equal(states.at(-1)?.output, '');
      workers[1]!.emit({ type: 'ready' });
      assert.equal(workers[1]!.messages.length, 1);
      workers[1]!.emit({ type: 'output', text: 'new output' });
      workers[1]!.emit({ type: 'done' });
      assert.equal(states.at(-1)?.output, 'new output');
      assert.equal(states.at(-1)?.status, 'complete');
    } finally {
      client.dispose();
    }
  });

  test('time limit produces an incomplete result and releases the worker', (context) => {
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const { client, workers, states } = session();
    try {
      client.start('position', { ...DEFAULT_ANALYSIS_SETTINGS, seconds: 5 });
      workers[0]!.emit({ type: 'ready' });
      context.mock.timers.tick(5000);
      assert.equal(states.at(-1)?.status, 'timeout');
      assert.match(states.at(-1)?.message ?? '', /incomplete/);
      assert.ok(workers[0]!.terminated);
    } finally {
      client.dispose();
    }
  });

  test('Popeye validation errors never become a false no-solution success', () => {
    const { client, workers, states } = session();
    try {
      client.start('position', DEFAULT_ANALYSIS_SETTINGS);
      workers[0]!.emit({ type: 'ready' });
      workers[0]!.emit({
        type: 'output',
        text: 'both sides need a king\nsolution finished.\n'
      });
      workers[0]!.emit({ type: 'done' });
      assert.equal(states.at(-1)?.status, 'error');
      assert.equal(states.at(-1)?.message, 'both sides need a king');
    } finally {
      client.dispose();
    }
  });

  test('unreadable native moves stop the search instead of silently disappearing', () => {
    const { client, workers, states } = session();
    try {
      client.start('position', DEFAULT_ANALYSIS_SETTINGS, { from: 48, to: 40 });
      workers[0]!.emit({ type: 'ready' });
      assert.deepEqual(workers[0]!.messages[0], {
        input: 'position',
        memoryMb: DEFAULT_ANALYSIS_SETTINGS.memoryMb,
        previousMove: { from: 48, to: 40 }
      });
      workers[0]!.emit({ type: 'output', text: '1.Ra2-a3 !', moves: [{}] });
      assert.equal(states.at(-1)?.status, 'error');
      assert.match(states.at(-1)?.message ?? '', /unreadable move/);
      assert.ok(workers[0]!.terminated);
      workers[0]!.emit({ type: 'done' });
      assert.equal(states.at(-1)?.status, 'error');
    } finally {
      client.destroy();
    }
  });

  test('the shipped Popeye WASM solves the neutral-pawn position with three real mates', async () => {
    const { output, moves } = await solvePopeye(
      buildAnalysisInput(neutral, '#1', DEFAULT_ANALYSIS_SETTINGS)
    );
    assert.match(output, /v4\.103/);
    assert.match(output, /Partial solution/);
    const lines = solutionLines(output, moves);
    assert.deepEqual(
      lines.map((line) => line.key),
      ['1.Qg6-h5 # !', '1.Qg6-g8 # !', '1.Qg6-g7 # !']
    );
    const queenSquares: [number, number][] = [
      [3, 7],
      [0, 6],
      [1, 6]
    ];
    lines.forEach((line, index) => {
      const [row, col] = queenSquares[index]!;
      const board = line.moves[0]!.board;
      assert.equal(board[row]![col], 'Q');
      assert.equal(board[2]![6], '');
      assert.equal(board[6]![0], 'nP');
      assert.equal(board[0]![7], 'k');
    });
  });

  test('malformed engine snapshots cannot replace the displayed board', () => {
    for (const value of [
      null,
      {},
      { text: 'Qh5', board: 'wQ;' },
      { text: 2, board: ';'.repeat(64) },
      { text: 'Qh5', board: 'xQ;' + ';'.repeat(63) }
    ]) {
      assert.equal(decodePreviewMove(value), null);
    }
  });

  for (const problem of POPEYE_PROBLEMS) {
    test(`published Popeye problem: ${problem.id}`, async () => {
      const input = buildAnalysisInput(
        problem.source,
        '#2',
        DEFAULT_ANALYSIS_SETTINGS
      );
      assert.doesNotMatch(input, /ChessViewerFEN|\bw - - 0 1\b/);
      const { output, moves } = await solvePopeye(input);
      assert.ok(moves.length > 0);
      const solutions = solutionLines(output, moves);
      assert.equal(solutions.length, 1);
      assert.equal(solutions[0]!.key, problem.firstSolution);
      assert.ok(solutions[0]!.variations.length > 0);
      assert.equal(
        solutions.flatMap((solution) => [
          ...solution.moves,
          ...solution.variations.flatMap((variation) => variation.moves)
        ]).length,
        moves.length,
        'every move remains attached to its own variation'
      );
    });
  }

  test('Kamikaze attributes survive engine input and the solved key move', async () => {
    const problem = POPEYE_PROBLEMS.find(({ id }) => id === 'circe-kamikaze')!;
    const input = buildAnalysisInput(
      problem.source,
      '#2',
      DEFAULT_ANALYSIS_SETTINGS
    );
    assert.equal(parseFEN(input)[7]![7], 'w@Q~Kamikaze');
    const { output, moves } = await solvePopeye(input);
    const [key] = solutionLines(output, moves);
    assert.equal(key!.moves[0]!.board[7]![2], 'w@Q~Kamikaze');
  });

  test('Popeye S knights and N nightriders remain distinct through engine input', () => {
    const { source } = POPEYE_PROBLEMS.find(
      ({ id }) => id === 'breton-nightrider'
    )!;
    const board = parseFEN(source);
    assert.equal(board[0]![4], 'w@N');
    assert.equal(board[7]![2], 'b@N');
    assert.equal(board[1]![1], 'N');
    assert.equal(board[6]![1], 'n');
    const input = buildAnalysisInput(source, '#2', DEFAULT_ANALYSIS_SETTINGS);
    assert.match(input, /Ne8/);
    assert.match(input, /Nc1/);
    assert.match(input, /Sb7/);
    assert.match(input, /Sb2/);
  });

  test('engine controls and the starting board precede all twin transformations', () => {
    const input = buildAnalysisInput(
      'BeginProblem\nStipulation #1\nPieces White Kf7 Qg6\nPieces Black Kh8\nTwin Move g6 h6\nEndProblem',
      '#1',
      DEFAULT_ANALYSIS_SETTINGS
    );
    assert.ok(
      input.indexOf('NoBoard MaxSolutions 3') < input.indexOf('twin Move')
    );
    assert.ok(input.indexOf('Pieces Black Kh8') < input.indexOf('twin Move'));
  });

  test('a warm spare worker serves the next search and is terminated on destroy', () => {
    const { client, workers } = session();
    client.warm();
    client.warm();
    assert.equal(workers.length, 1);
    client.start('first', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 1);
    client.warm();
    assert.equal(workers.length, 2);
    client.start('second', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(workers.length, 2);
    assert.ok(workers[0]!.terminated);
    client.warm();
    client.destroy();
    assert.ok(workers.every((worker) => worker.terminated));
  });

  test('a spare worker that became ready before the search is not waited for again', () => {
    const { client, workers, states } = session();
    client.warm();
    workers[0]!.emit({ type: 'ready' });
    client.start('problem', DEFAULT_ANALYSIS_SETTINGS);
    assert.equal(states.at(-1)?.status, 'running');
    assert.equal(workers[0]!.messages.length, 1);
    client.destroy();
  });
});
