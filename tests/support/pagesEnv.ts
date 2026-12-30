import { memoryStorage } from './globals';

export const storage = memoryStorage();
export const session = memoryStorage();

export const location = {
  href: 'https://chessviewer.test/',
  pathname: '/',
  search: '',
  hash: '',
  replace: (_url: string) => {}
};

export const historyCalls: unknown[][] = [];

export const browserDocument = Object.assign(new EventTarget(), {
  visibilityState: 'visible',
  title: ''
});

const browserWindow = Object.assign(new EventTarget(), {
  localStorage: storage,
  sessionStorage: session,
  location,
  history: {
    replaceState: (...args: unknown[]) => {
      historyCalls.push(args);
    },
    pushState: (...args: unknown[]) => {
      historyCalls.push(args);
    },
    back: () => {}
  }
});

for (const [key, value] of Object.entries({
  window: browserWindow,
  document: browserDocument,
  localStorage: storage,
  sessionStorage: session
}))
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value
  });

export { browserWindow };
