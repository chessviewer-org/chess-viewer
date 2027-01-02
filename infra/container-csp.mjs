import { readFileSync } from 'node:fs';

const headers = new Map();
let route;
for (const line of readFileSync('dist/_headers', 'utf8').split('\n')) {
  if (line.startsWith('/')) route = line.trim();
  const policy = line.trim().match(/^Content-Security-Policy: (.+)$/)?.[1];
  if (route && policy) headers.set(route, policy);
}

function policyFor(route) {
  const policy = headers.get(route);
  if (!policy) throw new Error(`Missing CSP for ${route} in dist/_headers`);
  return JSON.stringify(policy);
}

console.log(`map $uri $chess_csp {
    default ${policyFor('/*')};
    ~^/embed(\\.html)?$ ${policyFor('/embed')};
    /wasm/popeye/worker.js ${policyFor('/wasm/popeye/worker.js')};
    ~^/wasm/stockfish/.*\\.js$ ${policyFor('/wasm/stockfish/*.js')};
}`);
