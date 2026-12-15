for (const name of ['window', 'document'])
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value: new EventTarget()
  });

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: { getItem: () => null, setItem() {}, removeItem() {} }
});
