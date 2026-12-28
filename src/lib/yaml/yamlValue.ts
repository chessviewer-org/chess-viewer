export type YamlValue = string | number | null | YamlValue[] | YamlMap;
export type YamlMap = Map<string, YamlValue>;

const INTEGER = /^(?:0|-?[1-9]\d{0,14})$/;
const NULL = /^(?:~|null|Null|NULL)?$/;

export class YamlError extends Error {
  constructor(readonly line: number) {
    super(`Invalid YAML at line ${line}.`);
    this.name = 'YamlError';
  }
}

export function plainValue(text: string): string | number | null {
  if (NULL.test(text)) return null;
  return INTEGER.test(text) ? Number(text) : text;
}
