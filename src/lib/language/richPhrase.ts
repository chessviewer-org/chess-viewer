import { createElement, Fragment, type ReactNode } from 'react';

import type { Phrase } from './catalog';
import { type Placeholder, tKnown } from './translate';

export function tRich<Text extends Phrase>(
  phrase: Text,
  values: Readonly<Record<Placeholder<Text>, ReactNode>>
): ReactNode {
  const parts = tKnown(phrase).split(/\{(\w+)\}/);
  return createElement(
    Fragment,
    null,
    ...parts.map((part, index) =>
      index % 2 === 1 ? values[part as Placeholder<Text>] : part
    )
  );
}
