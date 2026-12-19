import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const POPEYE_RUNNER = fileURLToPath(
  new URL('./popeyeRunner.mjs', import.meta.url)
);

export const STOCKFISH_LINE =
  'info depth 14 seldepth 18 multipv 1 score cp 35 nodes 120000 nps 600000 time 200 pv e2e4 e7e5 g1f3';

export const engineLog: string[] = [];

type Message = { data: unknown };

class EngineWorker {
  onmessage: ((event: Message) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  terminated = false;

  constructor(readonly url: string) {
    engineLog.push(`start ${url}`);
    if (this.isPopeye) this.reply({ type: 'ready' });
  }

  private get isPopeye() {
    return this.url.includes('/popeye/');
  }

  private reply(data: unknown) {
    setTimeout(() => {
      if (!this.terminated) this.onmessage?.({ data });
    }, 0);
  }

  postMessage(message: unknown) {
    if (this.isPopeye) {
      void this.solve(message as { input: string; previousMove?: unknown });
      return;
    }
    if (typeof message !== 'string') return;
    engineLog.push(message);
    if (message === 'uci') {
      this.reply('id name Stockfish 18');
      this.reply('option name MultiPV type spin default 1 min 1 max 500');
      this.reply('option name Threads type spin default 1 min 1 max 1024');
      this.reply('option name Hash type spin default 16 min 1 max 33554432');
      this.reply('uciok');
    } else if (message === 'isready') this.reply('readyok');
    else if (message.startsWith('go')) {
      this.reply(STOCKFISH_LINE);
      this.reply('bestmove e2e4 ponder e7e5');
    } else if (message === 'stop') this.reply('bestmove e2e4');
  }

  private async solve({
    input,
    previousMove
  }: {
    input: string;
    previousMove?: unknown;
  }) {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        POPEYE_RUNNER,
        input,
        ...(previousMove ? [JSON.stringify(previousMove)] : [])
      ],
      { timeout: 20_000, maxBuffer: 16 * 1024 * 1024 }
    );
    const result = JSON.parse(stdout) as { output: string; moves: unknown[] };
    this.reply({ type: 'output', text: result.output, moves: result.moves });
    this.reply({ type: 'done' });
  }

  terminate() {
    this.terminated = true;
  }

  addEventListener() {}

  removeEventListener() {}
}

export function installFakeEngines() {
  Object.defineProperty(globalThis, 'Worker', {
    configurable: true,
    writable: true,
    value: EngineWorker
  });
}
