import type { ComponentProps } from 'react';

import { KeywordEditor } from './KeywordEditor';
import { ProblemGroup } from './ProblemGroup';

type EditorProps = ComponentProps<typeof KeywordEditor>;

interface Props extends Pick<
  EditorProps,
  'noun' | 'keywords' | 'grammar' | 'value' | 'onChange' | 'inputRef'
> {
  id: string;
  label: string;
  hint: string;
  error: string | null;
}

export function KeywordGroup({ id, label, hint, error, ...editor }: Props) {
  return (
    <ProblemGroup id={id} label={label} hint={hint} error={error}>
      {(describedBy) => (
        <KeywordEditor
          id={id}
          invalid={error !== null}
          describedBy={describedBy}
          {...editor}
        />
      )}
    </ProblemGroup>
  );
}
