import { FAIRY_ATTRIBUTES } from '@/shared/constants/fairyCatalogue';

import styles from './styles/fairy-catalogue.module.scss';

interface Props {
  attributes: string[];
  onToggle: (attribute: string) => void;
  onClear: () => void;
}

export function AttributeFilter({ attributes, onToggle, onClear }: Props) {
  return (
    <div
      role="group"
      aria-label="Attributes for named pieces"
      className={styles.attributeOptions}
    >
      {FAIRY_ATTRIBUTES.map((attribute) => (
        <button
          key={attribute}
          type="button"
          aria-pressed={attributes.includes(attribute)}
          className={styles.attributeChip}
          onClick={() => onToggle(attribute)}
        >
          {attribute}
        </button>
      ))}
      <button
        type="button"
        className={styles.clearAttributes}
        disabled={attributes.length === 0}
        onClick={onClear}
      >
        Clear
      </button>
    </div>
  );
}
