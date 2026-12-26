import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight
} from '@/assets/icons';
import { t } from '@/lib/language/translate';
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
      dir="ltr"
      className={styles.historyControls}
      aria-label={t('Navigate analysis moves')}
    >
      <button
        type="button"
        disabled={node.parent === null}
        onClick={() => onSelect(0)}
        aria-label={t('Go to starting position')}
        title={t('Starting position')}
      >
        <ChevronFirst />
      </button>
      <button
        type="button"
        disabled={node.parent === null}
        onClick={() => onSelect(node.parent!)}
        aria-label={t('Previous move')}
        title={t('Previous move')}
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        disabled={next === undefined}
        onClick={() => onSelect(next!)}
        aria-label={t('Next move')}
        title={t('Next move')}
      >
        <ChevronRight />
      </button>
      <button
        type="button"
        disabled={current === last}
        onClick={() => onSelect(last)}
        aria-label={t('Go to end of main line')}
        title={t('End of main line')}
      >
        <ChevronLast />
      </button>
    </nav>
  );
}
