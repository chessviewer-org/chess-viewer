import { memo } from 'react';

import { t } from '@/lib/language/translate';
import { tokenizeLatexLine } from '@/views/latex/utils/latexSyntax';

import styles from './styles/preview-panel.module.scss';

export interface CodeLine {
  number: number;
  text: string;
}

interface CodePageProps {
  lines: CodeLine[];
  gutter: number;
}

export const CodePage = memo(function CodePage({
  lines,
  gutter
}: CodePageProps) {
  return (
    <pre
      tabIndex={0}
      aria-label={t('Generated LaTeX source')}
      className={styles.codePage}
    >
      <code>
        {lines.map(({ number, text }) => (
          <span key={number} className={styles.codeLine}>
            <span
              aria-hidden="true"
              className={styles.lineNumber}
              style={{ minWidth: `${gutter}ch` }}
            >
              {number}
            </span>
            <span className={styles.lineText}>
              {tokenizeLatexLine(text).map((token) => (
                <span key={token.start} data-token={token.kind}>
                  {token.text}
                </span>
              ))}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
});
