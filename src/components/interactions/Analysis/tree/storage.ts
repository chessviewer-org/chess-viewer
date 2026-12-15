import { serializePosition, validateFEN } from '@/shared/utils/fenParser';

import { type AnalysisTree, MOVE_ANNOTATIONS } from './model';

/** Reject incomplete snapshots before the editor follows their parent/child links. */
export function restoreAnalysisTree(value: unknown): AnalysisTree | null {
  try {
    if (!value || typeof value !== 'object') return null;
    const tree = value as AnalysisTree;
    if (
      !tree.nodes ||
      !tree.preferred ||
      !Number.isInteger(tree.current) ||
      !Number.isInteger(tree.nextId) ||
      tree.nodes[0]?.parent !== null ||
      !tree.nodes[tree.current]
    )
      return null;
    const visited = new Set<number>();
    const pending = [0];
    while (pending.length) {
      const id = pending.pop()!;
      const node = tree.nodes[id];
      if (
        visited.has(id) ||
        !node ||
        node.id !== id ||
        id < 0 ||
        !Number.isInteger(id) ||
        id >= tree.nextId ||
        !Array.isArray(node.children) ||
        !['move', 'edit', 'position'].includes(node.note.kind) ||
        typeof node.note.text !== 'string' ||
        typeof node.note.description !== 'string' ||
        typeof node.position.metadata.fenMetadata !== 'string' ||
        (node.annotation !== undefined &&
          !MOVE_ANNOTATIONS.includes(node.annotation)) ||
        !Array.isArray(node.position.board) ||
        node.position.board.length !== 8 ||
        !node.position.board.every(
          (row) =>
            Array.isArray(row) &&
            row.length === 8 &&
            row.every((cell) => typeof cell === 'string')
        ) ||
        !validateFEN(
          serializePosition(node.position.board, node.position.metadata)
        )
      )
        return null;
      visited.add(id);
      for (const child of node.children) {
        if (tree.nodes[child]?.parent !== id) return null;
        pending.push(child);
      }
      if (
        tree.preferred[id] !== undefined &&
        !node.children.includes(tree.preferred[id]!)
      )
        return null;
    }
    return visited.size === Object.keys(tree.nodes).length ? tree : null;
  } catch {
    return null;
  }
}
