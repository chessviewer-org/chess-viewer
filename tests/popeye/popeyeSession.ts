import { type AnalysisState, PopeyeClient } from '@/lib/engines/popeye/client';

class FakeWorker {
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  messages: unknown[] = [];
  postMessage(value: unknown) {
    this.messages.push(value);
  }
  terminate() {
    this.terminated = true;
  }
  emit(value: unknown) {
    this.onmessage?.({ data: value } as MessageEvent<unknown>);
  }
}

export function popeyeSession() {
  const workers: FakeWorker[] = [];
  const states: AnalysisState[] = [];
  const client = new PopeyeClient(
    (state) => states.push(state),
    () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker as unknown as Worker;
    }
  );
  return { client, workers, states };
}
