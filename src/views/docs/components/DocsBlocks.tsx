import { CONTACT_EMAIL } from '@/config/projectLinks';
import { RichText } from '@/ui/RichText';
import styles from '@/views/docs/styles/docs.module.scss';

const DOC_VALUES = { email: `[${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})` };

interface TableBlock {
  readonly head: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export type DocBlock =
  | string
  | { readonly steps: readonly string[] }
  | { readonly bullets: readonly string[] }
  | { readonly pre: string }
  | TableBlock;

interface DocItemsProps {
  items: readonly string[];
}

function DocItems({ items }: DocItemsProps) {
  return items.map((item) => (
    <li key={item}>
      <RichText text={item} values={DOC_VALUES} />
    </li>
  ));
}

function DocTable({ head, rows }: TableBlock) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead className={styles.tableHead}>
          <tr>
            {head.map((label) => (
              <th key={label} scope="col" className={styles.headCell}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells) => (
            <tr key={cells[0]} className={styles.row}>
              {head.map((label, column) => (
                <td key={label} className={styles.cell}>
                  <RichText text={cells[column] ?? ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface DocBlockViewProps {
  block: DocBlock;
}

function DocBlockView({ block }: DocBlockViewProps) {
  if (typeof block === 'string')
    return (
      <p>
        <RichText text={block} values={DOC_VALUES} />
      </p>
    );
  if ('steps' in block)
    return (
      <ol className={styles.steps}>
        <DocItems items={block.steps} />
      </ol>
    );
  if ('bullets' in block)
    return (
      <ul className={styles.bullets}>
        <DocItems items={block.bullets} />
      </ul>
    );
  if ('pre' in block)
    return (
      <pre className={styles.codeBlock} dir="ltr">
        {block.pre}
      </pre>
    );
  return <DocTable {...block} />;
}

interface DocBlocksProps {
  blocks: readonly DocBlock[];
}

export function DocBlocks({ blocks }: DocBlocksProps) {
  return blocks.map((block) => (
    <DocBlockView key={JSON.stringify(block)} block={block} />
  ));
}
