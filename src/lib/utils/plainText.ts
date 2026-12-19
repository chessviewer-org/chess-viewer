export function plainText(value: string, maxLength: number): string {
  return value.replaceAll(/\s+/g, ' ').trim().slice(0, maxLength).trimEnd();
}
