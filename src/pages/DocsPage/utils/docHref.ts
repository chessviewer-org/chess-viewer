export function docHref(chapter: string) {
  return chapter === 'overview' ? '/docs' : `/docs?tab=${chapter}`;
}
