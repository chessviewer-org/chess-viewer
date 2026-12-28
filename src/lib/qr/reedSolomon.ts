const FIELD_POLYNOMIAL = 0x11d;
const FIELD_ORDER = 255;

const powers = new Uint8Array(FIELD_ORDER * 2);
const logs = new Uint8Array(FIELD_ORDER + 1);
for (let i = 0, value = 1; i < FIELD_ORDER; i++) {
  powers[i] = value;
  powers[i + FIELD_ORDER] = value;
  logs[value] = i;
  value = (value << 1) ^ ((value >> 7) * FIELD_POLYNOMIAL);
}

const logOf = (value: number) => logs[value] ?? 0;
const powerOf = (exponent: number) => powers[exponent] ?? 0;

function multiplyByPower(value: number, power: number): number {
  return value === 0 ? 0 : powerOf(logOf(value) + power);
}

function generatorLogs(degree: number): Uint8Array {
  const generator = new Uint8Array(degree);
  generator[degree - 1] = 1;
  for (let root = 0; root < degree; root++)
    for (let i = 0; i < degree; i++)
      generator[i] =
        multiplyByPower(generator[i] ?? 0, root) ^ (generator[i + 1] ?? 0);
  return generator.map(logOf);
}

export function errorCorrection(data: Uint8Array, length: number): Uint8Array {
  const generator = generatorLogs(length);
  const remainder = new Uint8Array(data.length + length);
  remainder.set(data);
  for (let i = 0; i < data.length; i++) {
    const lead = remainder[i] ?? 0;
    if (lead === 0) continue;
    const power = logOf(lead);
    for (let j = 0; j < length; j++)
      remainder[i + j + 1] =
        (remainder[i + j + 1] ?? 0) ^ powerOf((generator[j] ?? 0) + power);
  }
  return remainder.subarray(data.length);
}
