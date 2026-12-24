export class LoadedImage {
  onload: (() => void) | null = null;
  complete = true;
  width = 45;
  height = 45;
  naturalWidth = 45;
  naturalHeight = 45;
  crossOrigin = '';

  get src() {
    return '';
  }

  set src(_: string) {
    queueMicrotask(() => this.onload?.());
  }

  decode() {
    return Promise.resolve();
  }
}
