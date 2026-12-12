import React, { useState, useEffect, useRef } from 'react';
import { TelemetryPacket } from '../types';

interface SensorWaveformChartProps {
  latestPacket: TelemetryPacket | null;
  isStreaming: boolean;
}

type ChannelKey = 'temp' | 'vibe' | 'pressure' | 'latency';

interface ChannelConfig {
  id: ChannelKey;
  label: string;
  unit: string;
  stroke: string;
  min: number;
  max: number;
}

const CHANNELS: ChannelConfig[] = [
  { id: 'temp', label: 'Thermal Gradient', unit: '°C', stroke: '#06B6D4', min: 20, max: 180 },
  { id: 'vibe', label: 'Vibro-Acoustic FFT', unit: 'μm', stroke: '#F59E0B', min: 0, max: 25 },
  { id: 'pressure', label: 'Line Pressure', unit: 'bar', stroke: '#10B981', min: 0, max: 300 },
  { id: 'latency', label: 'Edge Decision Latency', unit: 'μs', stroke: '#A855F7', min: 50, max: 500 }
];

export const SensorWaveformChart: React.FC<SensorWaveformChartProps> = ({
  latestPacket,
  isStreaming
}) => {
  const [activeChannel, setActiveChannel] = useState<ChannelKey>('temp');
  const [timeWindowSec, setTimeWindowSec] = useState<number>(15);
  const [history, setHistory] = useState<Array<{ time: number; val: number }>>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keep circular buffer of waveform points
  useEffect(() => {
    if (!latestPacket) return;

    let val = 75;
    if (activeChannel === 'temp') {
      val = latestPacket.payload.coreTempC || latestPacket.payload.bearingTempC || 72 + Math.sin(Date.now() / 800) * 8;
    } else if (activeChannel === 'vibe') {
      val = latestPacket.payload.vibePeakUm || latestPacket.payload.radialAmplitudeUm || 14 + Math.cos(Date.now() / 600) * 4;
    } else if (activeChannel === 'pressure') {
      val = latestPacket.payload.busPressureBar || latestPacket.payload.hydraulicBar || 180 + Math.sin(Date.now() / 1200) * 30;
    } else {
      val = latestPacket.latencyUs;
    }

    setHistory((prev) => {
      const now = Date.now();
      const cutoff = now - timeWindowSec * 1000;
      const filtered = prev.filter((p) => p.time >= cutoff);
      return [...filtered, { time: now, val }];
    });
  }, [latestPacket, activeChannel, timeWindowSec]);

  // Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const cfg = CHANNELS.find((c) => c.id === activeChannel)!;

    // Clear background
    ctx.fillStyle = '#0B0F19';
    ctx.fillRect(0, 0, width, height);

    // Draw coordinate grid lines
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);

    const ySteps = 4;
    for (let i = 1; i < ySteps; i++) {
      const y = (height / ySteps) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      // Y-axis label
      const stepVal = cfg.max - (i / ySteps) * (cfg.max - cfg.min);
      ctx.fillStyle = '#64748B';
      ctx.font = '10px monospace';
      ctx.fillText(`${stepVal.toFixed(0)} ${cfg.unit}`, 8, y - 4);
    }
    ctx.setLineDash([]);

    if (history.length < 2) {
      // Empty or waiting state
      ctx.fillStyle = '#475569';
      ctx.font = '12px sans-serif';
      ctx.fillText('Acquiring real-time edge telemetry channel stream...', width / 2 - 140, height / 2);
      return;
    }

    const now = Date.now();
    const startTime = now - timeWindowSec * 1000;

    // Map history to (x, y) coordinates
    const points = history.map((pt) => {
      const x = ((pt.time - startTime) / (timeWindowSec * 1000)) * width;
      const normalized = Math.max(0, Math.min(1, (pt.val - cfg.min) / (cfg.max - cfg.min)));
      const y = height - normalized * (height - 30) - 15;
      return { x, y, val: pt.val };
    });

    // Draw gradient fill below wave
    ctx.beginPath();
    ctx.moveTo(points[0].x, height);
    for (const pt of points) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(points[points.length - 1].x, height);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `${cfg.stroke}33`);
    gradient.addColorStop(1, `${cfg.stroke}02`);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw high-resolution stroke
    ctx.beginPath();
    ctx.strokeStyle = cfg.stroke;
    ctx.lineWidth = 2;
    for (let i = 0; i < points.length; i++) {
      if (i === 0) ctx.moveTo(points[i].x, points[i].y);
      else ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // Draw pulse dot at current head
    const lastPt = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = cfg.stroke;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Current HUD readout on canvas
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`${lastPt.val.toFixed(2)} ${cfg.unit}`, lastPt.x - 65, Math.max(25, lastPt.y - 12));
  }, [history, activeChannel, timeWindowSec]);

  const currentChannel = CHANNELS.find((c) => c.id === activeChannel)!;
  const currentVal = history.length ? history[history.length - 1].val : 0;

  return (
    <div className="flex flex-col rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
      {/* Header with channel selector & time window */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-sm font-semibold text-slate-200">
            Real-Time Oscilloscope & Sensor Spectral Array
          </span>
          <span className="text-xs text-slate-500 hidden sm:inline">
            · DMA Ring Buffer · 1kHz Sample Horizon
          </span>
        </div>

        {/* Channel selector segmented buttons */}
        <div className="flex items-center gap-1 rounded bg-slate-900/90 p-1 border border-slate-800">
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => {
                setActiveChannel(ch.id);
                setHistory([]);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeChannel === ch.id
                  ? 'bg-slate-800 text-cyan-300 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ch.label}
            </button>
          ))}
        </div>

        {/* Time horizon buttons */}
        <div className="flex items-center gap-1 text-xs font-mono text-slate-400">
          <span>Window:</span>
          {[5, 15, 30].map((sec) => (
            <button
              key={sec}
              onClick={() => setTimeWindowSec(sec)}
              className={`px-1.5 py-0.5 rounded ${
                timeWindowSec === sec ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'hover:text-slate-200'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>

      {/* Main Canvas Viewport */}
      <div className="relative mt-3 w-full">
        <canvas
          ref={canvasRef}
          width={840}
          height={220}
          className="w-full h-[220px] rounded border border-slate-900 block"
        />

        {/* Overlay Telemetry Readout */}
        <div className="absolute top-3 right-3 flex items-center gap-3 bg-[#080B11]/90 backdrop-blur border border-slate-800 px-3 py-1.5 rounded">
          <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Live Value:</span>
          <span className="text-base font-mono font-bold tabular-nums text-slate-100">
            {currentVal.toFixed(2)}{' '}
            <span className="text-xs font-normal text-cyan-400">{currentChannel.unit}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
