import {
  CircleCheck,
  Clock,
  Download,
  Edit,
  Filter,
  Hourglass,
  MousePointer
} from '@/assets/icons';
import styles from '@/modules/history/styles/history-filters.module.scss';

export const STATUS_OPTIONS = [
  {
    value: '',
    label: 'All Status',
    icon: <Filter className={styles.optionIcon} />
  },
  {
    value: 'green',
    label: 'Fresh (< 7 days)',
    icon: <CircleCheck className={styles.optionIconFresh} />
  },
  {
    value: 'yellow',
    label: 'Aging (< 30 days)',
    icon: <Clock className={styles.optionIconAging} />
  },
  {
    value: 'red',
    label: 'Stale (< 90 days)',
    icon: <Hourglass className={styles.optionIconStale} />
  }
] as const;

export const SOURCE_OPTIONS = [
  {
    value: '',
    label: 'All Sources',
    icon: <Filter className={styles.optionIcon} />
  },
  {
    value: 'manual',
    label: 'Manual Input',
    icon: <Edit className={styles.optionIcon} />
  },
  {
    value: 'export',
    label: 'Export',
    icon: <Download className={styles.optionIcon} />
  },
  {
    value: 'drag',
    label: 'Drag & Drop',
    icon: <MousePointer className={styles.optionIcon} />
  }
] as const;

export const KIND_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'standard', label: 'Standard' },
  { value: 'fairy', label: 'Fairy' },
  { value: 'popeye', label: 'Popeye' }
] as const;

export const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently active' },
  { value: 'created', label: 'Newest created' },
  { value: 'title', label: 'Title A–Z' }
] as const;
