const isDevelopment = import.meta.env.DEV;

export const logger = {
  warn(...args: unknown[]): void {
    if (isDevelopment) console.warn(...args);
  },

  error(...args: unknown[]): void {
    console.error(...args);
  }
};
