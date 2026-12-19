import { type AnalysisSettings, threadedEngine } from './settings';

export class UciOptions {
  private hash = 0;
  private threads = 0;
  private multiPv = 0;

  reset() {
    this.hash = 0;
    this.threads = 0;
    this.multiPv = 0;
  }

  commands(settings: AnalysisSettings, moveCount: number): string[] {
    const commands: string[] = [];
    const multiPv = Math.min(settings.lines, moveCount);
    if (settings.memoryMb !== this.hash) {
      commands.push(`setoption name Hash value ${settings.memoryMb}`);
      this.hash = settings.memoryMb;
    }
    if (threadedEngine() && settings.threads !== this.threads) {
      commands.push(`setoption name Threads value ${settings.threads}`);
      this.threads = settings.threads;
    }
    if (multiPv !== this.multiPv) {
      commands.push(`setoption name MultiPV value ${multiPv}`);
      this.multiPv = multiPv;
    }
    return commands;
  }
}
