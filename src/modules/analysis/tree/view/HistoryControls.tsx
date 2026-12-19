import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight
} from '@/assets/icons';
import styles from '@/modules/analysis/styles/analysis.module.scss';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import {
  mainlineEndNode,
  nextLineNode
} from '@/modules/analysis/tree/navigation';

interface Props {
  tree: AnalysisTree;
  onSelect: (id: number) => void;
}

export function HistoryControls({ tree, onSelect }: Props) {
  const current = tree.current;
  const node = tree.nodes[current]!;
  const next = nextLineNode(tree);
  const last = mainlineEndNode(tree);
  return (
    <nav
      className={styles.historyControls}
      aria-label="Navigate analysis moves"
    >
      <button
        type="button"
        disabled={node.parent === null}
        onClick={() => onSelect(0)}
        aria-label="Go to starting position"
        title="Starting position"
      >
        <ChevronFirst />
      </button>
      <button
        type="button"
        disabled={node.parent === null}
        onClick={() => onSelect(node.parent!)}
        aria-label="Previous move"
        title="Previous move"
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        disabled={next === undefined}
        onClick={() => onSelect(next!)}
        aria-label="Next move"
        title="Next move"
      >
        <ChevronRight />
      </button>
      <button
        type="button"
        disabled={current === last}
        onClick={() => onSelect(last)}
        aria-label="Go to end of main line"
        title="End of main line"
      >
        <ChevronLast />
      </button>
    </nav>
  );
}
