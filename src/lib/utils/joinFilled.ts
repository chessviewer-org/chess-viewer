export function joinFilled(
  parts: readonly string[],
  separator: string
): string {
  return parts.filter(Boolean).join(separator);
}
