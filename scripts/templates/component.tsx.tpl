import styles from './styles/__KEBAB__.module.scss';

export interface __NAME__Props {
  title: string;
}

export function __NAME__({ title }: __NAME__Props) {
  return <section className={styles.root}>{title}</section>;
}
