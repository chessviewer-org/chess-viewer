import type { TestContext } from 'node:test';

const originals = new Map<
  object,
  Map<PropertyKey, PropertyDescriptor | undefined>
>();

export function stubProperty<T>(target: object, key: PropertyKey, value: T): T {
  let saved = originals.get(target);
  if (!saved) originals.set(target, (saved = new Map()));
  if (!saved.has(key))
    saved.set(key, Object.getOwnPropertyDescriptor(target, key));
  Object.defineProperty(target, key, {
    configurable: true,
    writable: true,
    value
  });
  return value;
}

export function stubGlobal<T>(key: string, value: T): T {
  return stubProperty(globalThis, key, value);
}

export function restoreStubs(): void {
  for (const [target, saved] of originals)
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(target, key, descriptor);
      else Reflect.deleteProperty(target, key);
    }
  originals.clear();
}

export function memoryStorage(values = new Map<string, string>()): Storage {
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key);
    },
    setItem: (key, value) => {
      values.set(key, String(value));
    }
  };
}

export const nextTask = () =>
  new Promise<void>((resolve) => setImmediate(resolve));

export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

export function captureConsole(
  context: TestContext,
  level: 'warn' | 'error'
): () => string[] {
  const spy = context.mock.method(console, level, () => {});
  return () => spy.mock.calls.map((call) => call.arguments.join(' '));
}
