import { type ComponentType, createElement } from 'react';

import type { PageText } from '@/lib/language/pageText';

export function pageModule(
  loader: () => Promise<{ default: ComponentType }>,
  text?: Pick<PageText, 'load'>
) {
  let Page: ComponentType | undefined;
  let pending: Promise<void> | undefined;
  let failure: unknown;
  const load = () =>
    (pending ??= Promise.all([loader(), text?.load()]).then(
      ([module]) => {
        Page = module.default;
        failure = undefined;
      },
      (error: unknown) => {
        pending = undefined;
        failure = error;
        throw error;
      }
    ));
  const Component = () => {
    if (failure) {
      const error = failure;
      failure = undefined;
      throw error;
    }
    if (!Page) throw load();
    return createElement(Page, {});
  };
  return { Component, load, isLoaded: () => Page !== undefined };
}
