import { type AnalysisState, EMPTY_ANALYSIS } from './analysisState';
import { watchDownload } from './downloadProgress';
import { buildSearchInput, gameEndMessage } from './input';
import { parseInfo } from './output';
import { applyUnread, newSearch, recordInfo, type Search } from './search';
import { type AnalysisSettings, modelById, threadedEngine } from './settings';
import { UciOptions } from './uciOptions';

export { type AnalysisState, EMPTY_ANALYSIS };

const LOAD_TIMEOUT_MS = 30_000;
const GRACE_MS = 5_000;
const FLUSH_MS = 100;
const DOWNLOAD_STEP = 0.01;
const CACHED_READ_MS = 400;

export class StockfishClient {
  private worker: Worker | null = null;
  private model = '';
  private progressPort: MessagePort | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private flushTimer: ReturnType<typeof setTimeout> | undefined;
  private startedAt = 0;
  private state = EMPTY_ANALYSIS;
  private pending: Search | null = null;
  private active: Search | null = null;
  private awaiting = 0;
  private readonly options = new UciOptions();
  constructor(
    private readonly update: (state: AnalysisState) => void,
    private readonly createWorker: (file: string) => Worker = (file) =>
      new Worker(`/wasm/stockfish/${file}`, { name: 'stockfish' })
  ) {}

  private readUnread() {
    if (this.active) this.state = applyUnread(this.state, this.active);
  }

  private publish(patch: Partial<AnalysisState>) {
    clearTimeout(this.flushTimer);
    this.flushTimer = undefined;
    this.readUnread();
    this.state = {
      ...this.state,
      ...patch,
      elapsedMs: this.startedAt ? performance.now() - this.startedAt : 0
    };
    this.update(this.state);
  }

  private send(command: string) {
    this.worker?.postMessage(command);
  }

  private reset() {
    clearTimeout(this.timer);
    clearTimeout(this.flushTimer);
    this.flushTimer = undefined;
    this.pending = null;
    this.active = null;
  }

  halt() {
    if (this.active) this.send('stop');
    this.reset();
  }

  stop() {
    this.readUnread();
    this.halt();
    this.publish({
      status: 'stopped',
      message: 'Stopped. The search is incomplete.'
    });
  }

  destroy() {
    this.progressPort?.close();
    this.progressPort = null;
    this.reset();
    this.worker?.terminate();
    this.worker = null;
  }

  private armLoadTimer() {
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () =>
        this.fail(
          'Stockfish could not load. Check your connection and try again.'
        ),
      LOAD_TIMEOUT_MS
    );
  }

  private fail(message: string) {
    this.destroy();
    this.publish({ status: 'error', message });
  }

  private connect(file: string) {
    const worker = this.createWorker(file);
    this.worker = worker;
    this.model = file;
    this.options.reset();
    this.awaiting = 1;
    worker.onerror = (event) => {
      if (this.worker !== worker) return;
      event.preventDefault();
      this.fail('Stockfish could not run. Reload the engine and try again.');
    };
    worker.onmessage = (event: MessageEvent<unknown>) => {
      if (this.worker === worker && typeof event.data === 'string')
        this.receive(event.data);
    };
    this.watchDownload(worker);
    this.send('uci');
  }

  private watchDownload(worker: Worker) {
    const startedAt = performance.now();
    this.progressPort = watchDownload(worker, (download) => {
      if (this.worker !== worker) return;
      if (this.pending) this.armLoadTimer();
      if (performance.now() - startedAt < CACHED_READ_MS) return;
      if (download - this.state.download >= DOWNLOAD_STEP || download === 1)
        this.publish({ download });
    });
  }

  private configure(search: Search) {
    for (const command of this.options.commands(
      search.settings,
      search.input.moves.length
    ))
      this.send(command);
    this.awaiting++;
    this.send('isready');
  }

  private receive(text: string) {
    if (text === 'uciok') {
      if (this.pending) this.configure(this.pending);
      this.awaiting--;
    } else if (text === 'readyok') {
      this.awaiting--;
      if (!this.awaiting && this.pending) this.run(this.pending);
    } else if (this.awaiting || !this.active) {
      return;
    } else if (text.startsWith('bestmove')) {
      this.readUnread();
      this.reset();
      this.publish({ status: 'complete' });
    } else {
      this.collect(text);
    }
  }

  private run(search: Search) {
    clearTimeout(this.timer);
    this.pending = null;
    this.active = search;
    this.startedAt = performance.now();
    this.publish({ status: 'running' });
    this.timer = setTimeout(
      () => this.stop(),
      search.settings.seconds * 1000 + GRACE_MS
    );
    this.send(`position fen ${search.input.fen}`);
    this.send(`go movetime ${search.settings.seconds * 1000}`);
  }

  private collect(text: string) {
    const info = parseInfo(text);
    if (!this.active || !info) return;
    const first = this.active.lines.size === 0;
    recordInfo(this.active, info);
    if (first) this.publish({});
    else this.flushTimer ??= setTimeout(() => this.publish({}), FLUSH_MS);
  }

  start(source: string, settings: AnalysisSettings, hypothetical = false) {
    this.halt();
    this.startedAt = 0;
    this.state = EMPTY_ANALYSIS;
    const input = buildSearchInput(source, hypothetical);
    const ended = gameEndMessage(input);
    if (ended) {
      this.publish({ status: 'complete', message: ended });
      return;
    }
    this.publish({ status: 'loading' });
    const search = newSearch(input, settings);
    const model = modelById(settings.model);
    const file = threadedEngine() ? model.threadedFile : model.file;
    try {
      if (this.worker && this.model !== file) this.destroy();
      this.pending = search;
      this.armLoadTimer();
      if (!this.worker) this.connect(file);
      else this.configure(search);
    } catch {
      this.fail('Your browser could not start the analysis worker.');
    }
  }
}
