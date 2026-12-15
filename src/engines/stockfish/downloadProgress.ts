export function watchDownload(
  worker: Worker,
  onPercent: (percent: number) => void
): MessagePort {
  const channel = new MessageChannel();
  channel.port1.onmessage = (event: MessageEvent<{ percent?: number }>) => {
    const percent = event.data?.percent;
    if (typeof percent === 'number')
      onPercent(Math.min(1, Math.max(0, percent)));
  };
  worker.postMessage('setoption name CanOutputEngineDownloadProgress');
  worker.postMessage({ progressPort: channel.port2 }, [channel.port2]);
  return channel.port1;
}
