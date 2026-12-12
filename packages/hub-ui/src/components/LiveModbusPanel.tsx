import { useMemo } from 'react';
import { useTelemetryStream } from '../hooks/useTelemetryStream';

export function LiveModbusPanel() {
  const { frames, latest, connected } = useTelemetryStream('ws://localhost:8080', 120);

  // Ready to pass directly into your D3 latency heatmap
  const latencySeries = useMemo(
    () =>
      frames.map((f) => ({
        sequence: f.sequence,
        timestampMs: f.timestampMs,
        latencyUs: f.pollLatencyUs,
      })),
    [frames],
  );

  const avgLatencyUs = useMemo(() => {
    if (latencySeries.length === 0) return 0;
    const sum = latencySeries.reduce((acc, p) => acc + p.latencyUs, 0);
    return sum / latencySeries.length;
  }, [latencySeries]);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-zinc-100">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              connected ? 'bg-emerald-400' : 'bg-rose-500'
            }`}
          />
          <h2 className="text-sm font-semibold tracking-wide uppercase">
            Modbus TCP Live Stream {latest ? `· ${latest.deviceId}` : ''}
          </h2>
        </div>
        <div className="font-mono text-xs text-zinc-400">
          {latest
            ? `seq #${latest.sequence} · ${latest.pollLatencyUs.toFixed(1)} µs (avg ${avgLatencyUs.toFixed(1)} µs)`
            : 'Waiting for frames…'}
        </div>
      </div>

      {latest && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {latest.samples.map((s) => (
            <div
              key={s.tagId}
              className="rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-mono">{s.tagId}</span>
                <span
                  className={
                    s.quality === 'GOOD' ? 'text-emerald-400' : 'text-amber-400'
                  }
                >
                  {s.quality}
                </span>
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-white">
                {typeof s.value === 'number' ? s.value.toFixed(2) : String(s.value)}
                {s.unit ? (
                  <span className="ml-1 text-xs font-normal text-zinc-400">
                    {s.unit}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}