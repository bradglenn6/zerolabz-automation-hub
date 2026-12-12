import { useEffect, useState } from 'react';
import { TelemetryFrameSchema, type TelemetryFrame } from '@zerolabz/shared-protocol';

export function useTelemetryStream(url = 'ws://localhost:8080', maxHistory = 120) {
  const [frames, setFrames] = useState<TelemetryFrame[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const ws = new WebSocket(url);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const raw = JSON.parse(event.data);
        const parsed = TelemetryFrameSchema.safeParse(raw.frame);
        if (parsed.success) {
          setFrames((prev) => [...prev.slice(-(maxHistory - 1)), parsed.data]);
        }
      } catch {
        // Ignore malformed frames
      }
    };
    return () => ws.close();
  }, [url, maxHistory]);

  return { frames, latest: frames.at(-1) ?? null, connected };
}