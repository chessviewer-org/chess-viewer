import { memoryStorage } from './globals';

export const storage = memoryStorage();

export const win = Object.assign(new EventTarget(), {
  localStorage: storage
});

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  writable: true,
  value: win
});
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: storage
});
