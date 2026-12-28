import { type ComponentType, createElement } from 'react';

export function pageModule<Props extends object = object>(
  loader: () => Promise<ComponentType<Props>>,
  prepare?: () => Promise<unknown>
) {
  let Page: ComponentType<Props> | undefined;
  let pending: Promise<void> | undefined;
  let failure: unknown;
  const load = () =>
    (pending ??= Promise.all([loader(), prepare?.()]).then(
      ([component]) => {
        Page = component;
        failure = undefined;
      },
      (error: unknown) => {
        pending = undefined;
        failure = error;
        throw error;
      }
    ));
  const Component = (props: Props) => {
    if (failure) {
      const error = failure;
      failure = undefined;
      throw error;
    }
    if (!Page) throw load();
    return createElement(Page, props);
  };
  return { Component, load, isLoaded: () => Page !== undefined };
}
