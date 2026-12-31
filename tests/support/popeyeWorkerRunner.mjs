import { readFile } from 'node:fs/promises';

const messages = [];
globalThis.self = {};
globalThis.postMessage = (message) => messages.push(message);
globalThis.fetch = async (url) =>
  new Response(await readFile(new URL(url)), {
    headers: { 'Content-Type': 'application/wasm' }
  });
await import('../../public/wasm/popeye/worker.js');
self.onmessage?.({ data: { input: process.argv[2], memoryMb: 32 } });
const outputs = messages.filter(({ type }) => type === 'output');
console.log(
  JSON.stringify({
    types: [...new Set(messages.map(({ type }) => type))],
    last: messages.at(-1),
    text: outputs.map(({ text }) => text).join(''),
    positions: outputs.reduce((sum, { moves }) => sum + moves.length, 0)
  })
);
process.exitCode = 0;
