import ts from 'typescript';

export interface Mutant {
  start: number;
  end: number;
  line: number;
  original: string;
  replacement: string;
  runsOnLoad: boolean;
}

const OPERATOR_SWAPS: Partial<Record<ts.SyntaxKind, string>> = {
  [ts.SyntaxKind.EqualsEqualsEqualsToken]: '!==',
  [ts.SyntaxKind.ExclamationEqualsEqualsToken]: '===',
  [ts.SyntaxKind.LessThanToken]: '<=',
  [ts.SyntaxKind.LessThanEqualsToken]: '<',
  [ts.SyntaxKind.GreaterThanToken]: '>=',
  [ts.SyntaxKind.GreaterThanEqualsToken]: '>',
  [ts.SyntaxKind.AmpersandAmpersandToken]: '||',
  [ts.SyntaxKind.BarBarToken]: '&&',
  [ts.SyntaxKind.PlusToken]: '-',
  [ts.SyntaxKind.MinusToken]: '+',
  [ts.SyntaxKind.AsteriskToken]: '/',
  [ts.SyntaxKind.SlashToken]: '*'
};

function isTextConcatenation(node: ts.BinaryExpression): boolean {
  return [node.left, node.right].some(
    (side) =>
      ts.isStringLiteralLike(side) ||
      ts.isTemplateExpression(side) ||
      (ts.isBinaryExpression(side) && isTextConcatenation(side))
  );
}

function replacementsFor(node: ts.Node, text: string): [ts.Node, string][] {
  if (ts.isBinaryExpression(node)) {
    const swap = OPERATOR_SWAPS[node.operatorToken.kind];
    return swap === undefined || isTextConcatenation(node)
      ? []
      : [[node.operatorToken, swap]];
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return [[node, 'false']];
  if (node.kind === ts.SyntaxKind.FalseKeyword) return [[node, 'true']];
  if (ts.isNumericLiteral(node)) return [[node, `(${text} + 1)`]];
  if (ts.isIfStatement(node) || ts.isConditionalExpression(node)) {
    const test = ts.isIfStatement(node) ? node.expression : node.condition;
    return [[test, `!(${test.getText()})`]];
  }
  if (ts.isExpressionStatement(node) && ts.isCallExpression(node.expression))
    return [[node, ';']];
  return [];
}

export function findMutants(path: string, source: string): Mutant[] {
  const file = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const mutants: Mutant[] = [];
  const visit = (node: ts.Node, runsOnLoad: boolean): void => {
    if (ts.isTypeNode(node) || ts.isInterfaceDeclaration(node)) return;
    if (ts.isImportDeclaration(node)) return;
    for (const [target, replacement] of replacementsFor(node, node.getText()))
      mutants.push({
        start: target.getStart(),
        end: target.getEnd(),
        line: file.getLineAndCharacterOfPosition(target.getStart()).line + 1,
        original: target.getText(),
        replacement,
        runsOnLoad
      });
    const children = runsOnLoad && !ts.isFunctionLike(node);
    ts.forEachChild(node, (child) => visit(child, children));
  };
  visit(file, true);
  return mutants.sort((a, b) => a.start - b.start || a.end - b.end);
}

export function applyMutant(source: string, mutant: Mutant): string {
  return (
    source.slice(0, mutant.start) +
    mutant.replacement +
    source.slice(mutant.end)
  );
}

export function rankSuites(
  target: string,
  suites: readonly string[],
  importsOf: (file: string) => readonly string[]
): string[] {
  const distances = new Map<string, number>();
  for (const suite of suites) {
    const seen = new Set([suite]);
    let layer = [suite];
    for (let distance = 0; layer.length > 0; distance++) {
      if (layer.includes(target)) {
        distances.set(suite, distance);
        break;
      }
      layer = layer.flatMap(importsOf).filter((file) => {
        if (seen.has(file)) return false;
        seen.add(file);
        return true;
      });
    }
  }
  return [...distances]
    .sort(([a, x], [b, y]) => x - y || a.localeCompare(b))
    .map(([suite]) => suite);
}

export function unreachedLines(lcov: string): Map<string, Set<number>> {
  const files = new Map<string, Set<number>>();
  let lines = new Set<number>();
  for (const row of lcov.split('\n')) {
    if (row.startsWith('SF:')) {
      lines = new Set();
      files.set(row.slice(3), lines);
    }
    const hit = /^DA:(\d+),(\d+)/.exec(row);
    if (hit && hit[2] === '0') lines.add(Number(hit[1]));
  }
  return files;
}
