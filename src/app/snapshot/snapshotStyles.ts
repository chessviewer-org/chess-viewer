const BUILT_STYLESHEET = /^\/static\/css\/[\w.-]+\.css$/;

export function isSnapshotStylesheet(path: unknown): path is string {
  return typeof path === 'string' && BUILT_STYLESHEET.test(path);
}

export function snapshotStylesheets(): string[] {
  return Array.from(
    document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
    (link) => new URL(link.href)
  )
    .filter(
      ({ origin, pathname }) =>
        origin === window.location.origin && isSnapshotStylesheet(pathname)
    )
    .map(({ pathname }) => pathname);
}
