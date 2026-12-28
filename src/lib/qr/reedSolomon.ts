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

function generatorLogs(degree: number): Uint8Array {
  const generator = new Uint8Array(degree + 1);
  generator[degree] = 1;
  for (let root = 0; root < degree; root++)
    for (let i = degree - root - 1; i < degree; i++)
      generator[i]! ^= multiplyByPower(generator[i + 1]!, root);
  return generator.map((coefficient) => logs[coefficient]!);
}

function multiplyByPower(value: number, power: number): number {
  return value === 0 ? 0 : powers[logs[value]! + power]!;
}

export function errorCorrection(data: Uint8Array, length: number): Uint8Array {
  const generator = generatorLogs(length);
  const remainder = new Uint8Array(data.length + length);
  remainder.set(data);
  for (let i = 0; i < data.length; i++) {
    const lead = remainder[i]!;
    if (lead === 0) continue;
    const power = logs[lead]!;
    for (let j = 1; j <= length; j++)
      remainder[i + j]! ^= powers[generator[length - j]! + power]!;
  }
  return remainder.subarray(data.length);
}
