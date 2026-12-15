export * from './colorVision';
export * from './contrastPreference';
export * from './dragSensitivity';
export { readPreference } from './preferenceStorage';
export * from './reducedMotion';

export const focusOnMount = (element: HTMLElement | null) => element?.focus();
