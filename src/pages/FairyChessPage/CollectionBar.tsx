import { ChevronLeft, ChevronRight, X } from '@/assets/icons';
import { CustomSelect } from '@/shared/ui/CustomSelect';
import { PageAction } from '@/shared/ui/PageHeader/PageHeader';

import type { ProblemCollection } from './hooks/useProblemCollection';
import styles from './styles/collection-bar.module.scss';

interface CollectionBarProps {
  collection: ProblemCollection;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export function CollectionBar({
  collection,
  onSelect,
  onClose
}: CollectionBarProps) {
  const { name, problems, index } = collection;
  const options = problems.map((problem, value) => ({
    value,
    label: problem.label
  }));
  return (
    <div
      className={styles.bar}
      role="group"
      aria-label={`Problem collection ${name}`}
    >
      <span className={styles.name} title={name}>
        {name}
      </span>
      <div className={styles.controls}>
        <PageAction
          icon={<ChevronLeft aria-hidden="true" />}
          label="Previous"
          aria-label="Previous problem"
          disabled={index === 0}
          onClick={() => onSelect(index - 1)}
        />
        <div className={styles.select}>
          <CustomSelect
            value={index}
            onChange={onSelect}
            options={options}
            placeholder="Problem"
            label=""
          />
        </div>
        <span className={styles.count} aria-live="polite">
          {index + 1} / {problems.length}
        </span>
        <PageAction
          icon={<ChevronRight aria-hidden="true" />}
          label="Next"
          aria-label="Next problem"
          disabled={index === problems.length - 1}
          onClick={() => onSelect(index + 1)}
        />
        <PageAction
          icon={<X aria-hidden="true" />}
          label="Close"
          aria-label="Close the collection"
          onClick={onClose}
        />
      </div>
    </div>
  );
}
