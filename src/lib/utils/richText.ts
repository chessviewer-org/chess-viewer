export type TextValues = Readonly<Record<string, string | number>>;

export function fillText(text: string, values: TextValues = {}): string {
  return text.replaceAll(/\{(\w+)\}/g, (placeholder, name: string) =>
    String(values[name] ?? placeholder)
  );
}

export function plainText(text: string): string {
  return text
    .replaceAll(/\[\[(.+?)\]\]/g, '$1')
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replaceAll(/\*\*|`/g, '');
}
