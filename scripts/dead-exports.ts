import path from 'node:path';
import ts from 'typescript';

export interface DeadExport {
  path: string;
  line: number;
  name: string;
  reason: string;
}

const DEFAULT_EXPORT = 'default';

function declaredName(node: ts.Node): boolean {
  const { parent } = node;
  return (
    (ts.isFunctionDeclaration(parent) ||
      ts.isClassDeclaration(parent) ||
      ts.isInterfaceDeclaration(parent) ||
      ts.isTypeAliasDeclaration(parent) ||
      ts.isEnumDeclaration(parent) ||
      ts.isVariableDeclaration(parent)) &&
    parent.name === node
  );
}

export function findDeadExports(
  program: ts.Program,
  isSource: (file: string) => boolean
): DeadExport[] {
  const checker = program.getTypeChecker();
  const users = new Map<ts.Symbol, Set<string>>();

  const recordUse = (symbol: ts.Symbol | undefined, file: string) => {
    for (let current = symbol; current;) {
      let files = users.get(current);
      if (!files) users.set(current, (files = new Set()));
      files.add(file);
      current =
        current.flags & ts.SymbolFlags.Alias
          ? checker.getImmediateAliasedSymbol(current)
          : undefined;
    }
  };

  const visit = (node: ts.Node, file: string): void => {
    if (ts.isExportDeclaration(node)) return;
    if (ts.isIdentifier(node) && !declaredName(node)) {
      recordUse(checker.getSymbolAtLocation(node), file);
      if (ts.isShorthandPropertyAssignment(node.parent))
        recordUse(checker.getShorthandAssignmentValueSymbol(node.parent), file);
      if (ts.isBindingElement(node.parent)) {
        const key = node.parent.propertyName ?? node.parent.name;
        if (key === node)
          recordUse(
            checker
              .getTypeAtLocation(node.parent.parent)
              .getProperty(node.text),
            file
          );
      }
    }
    ts.forEachChild(node, (child) => visit(child, file));
  };

  const sources = program
    .getSourceFiles()
    .filter((file) => !file.isDeclarationFile);
  for (const file of sources) visit(file, file.fileName);

  const dead: DeadExport[] = [];
  for (const file of sources.filter((entry) => isSource(entry.fileName))) {
    const symbol = checker.getSymbolAtLocation(file);
    if (!symbol) continue;
    for (const exported of symbol.exports?.values() ?? []) {
      const [declaration] = exported.declarations ?? [];
      if (
        !declaration ||
        ts.isExportDeclaration(declaration) ||
        exported.name === DEFAULT_EXPORT
      )
        continue;
      const files = [...(users.get(exported) ?? [])];
      const elsewhere = files.filter((user) => user !== file.fileName);
      if (elsewhere.some(isSource)) continue;
      const usedHere = files.includes(file.fileName);
      const usedByTests = elsewhere.length > 0;
      if (usedHere && usedByTests) continue;
      dead.push({
        path: path.relative(program.getCurrentDirectory(), file.fileName),
        line:
          file.getLineAndCharacterOfPosition(declaration.getStart()).line + 1,
        name: exported.name,
        reason: usedHere
          ? 'is used only in its own file; drop the export keyword'
          : usedByTests
            ? 'is used only by tests; delete it'
            : 'is never used; delete it'
      });
    }
  }
  return dead.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
}
