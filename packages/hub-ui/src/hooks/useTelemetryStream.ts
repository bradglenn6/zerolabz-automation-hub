import { useEffect, useMemo, useState } from 'react';
import { TelemetryFrameSchema, type TelemetryFrame } from '@zerolabz/shared-protocol';

export interface ChipSecurityMeta {
  mode: 'pqc-chip' | 'passthrough';
  sessionId: number;
  epochId: number;
  seqNo: string;
  sealLatencyUs: number;
  aadSha256: string;
  ciphertextBase64?: string;
}

export function useTelemetryStream(url = 'ws://localhost:8080', maxHistory = 120) {
  const [frames, setFrames] = useState<TelemetryFrame[]>([]);
  const [chipSecurity, setChipSecurity] = useState<ChipSecurityMeta | null>(null);
  const [sealLatenciesUs, setSealLatenciesUs] = useState<number[]>([]);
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
        if (
          raw.chipSecurity &&
          (raw.chipSecurity.mode === 'pqc-chip' || raw.chipSecurity.mode === 'passthrough')
        ) {
          const meta = raw.chipSecurity as ChipSecurityMeta;
          setChipSecurity(meta);
          if (typeof meta.sealLatencyUs === 'number' && Number.isFinite(meta.sealLatencyUs)) {
            setSealLatenciesUs((prev) => [...prev.slice(-(maxHistory - 1)), meta.sealLatencyUs]);
          }
        }
      } catch {
        // Ignore malformed frames
      }
    };
    return () => ws.close();
  }, [url, maxHistory]);

  const avgSealLatencyUs = useMemo(() => {
    if (sealLatenciesUs.length === 0) return 0;
    return sealLatenciesUs.reduce((acc, v) => acc + v, 0) / sealLatenciesUs.length;
  }, [sealLatenciesUs]);

  return {
    frames,
    latest: frames.at(-1) ?? null,
    connected,
    chipSecurity,
    avgSealLatencyUs,
  };
}
