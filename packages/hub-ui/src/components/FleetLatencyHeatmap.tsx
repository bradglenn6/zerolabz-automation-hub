import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { DeviceWrapper, TelemetryPacket } from '../types';
import { telemetryEngine } from '../services/telemetryEngine';
import { Activity, Flame, Sliders, AlertTriangle, RefreshCw, Info } from 'lucide-react';

interface FleetLatencyHeatmapProps {
  devices: DeviceWrapper[];
  onSelectDevice?: (device: DeviceWrapper) => void;
}

interface CellData {
  deviceIndex: number;
  deviceId: string;
  deviceName: string;
  timeSlot: number; // 0 to TIME_SLOTS - 1
  timeLabel: string;
  meanLatencyUs: number;
  peakLatencyUs: number;
  sampleCount: number;
  isCongested: boolean;
}

const TIME_SLOTS = 24; // 24 columns representing recent history windows
const SLOT_DURATION_MS = 2000; // 2s per bucket = 48 seconds total time horizon
const SLA_CONGESTION_THRESHOLD_US = 350; // SLA budget in microseconds

export const FleetLatencyHeatmap: React.FC<FleetLatencyHeatmapProps> = ({
  devices,
  onSelectDevice
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [congestionThresholdUs, setCongestionThresholdUs] = useState<number>(350);
  const [selectedCell, setSelectedCell] = useState<CellData | null>(null);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    data: CellData;
  } | null>(null);
  const [viewMetric, setViewMetric] = useState<'latency' | 'throughput'>('latency');
  const [totalArrivals, setTotalArrivals] = useState<number>(0);

  // Store matrix history: deviceId -> Array of 24 time slots
  // Each slot: { totalLatency: number, peakLatency: number, count: number }
  const matrixDataRef = useRef<Map<string, Array<{ totalLatency: number; peakLatency: number; count: number }>>>(
    new Map()
  );

  // Initialize matrix with baseline data for all devices
  useEffect(() => {
    const map = new Map<string, Array<{ totalLatency: number; peakLatency: number; count: number }>>();

    devices.forEach((dev) => {
      const slots = [];
      const baseLat = dev.meanDecisionLatencyUs;
      for (let i = 0; i < TIME_SLOTS; i++) {
        // Generate realistic baseline jitter
        const count = Math.floor(8 + Math.random() * 14);
        const jitter = (Math.random() - 0.45) * 60;
        const mean = Math.max(90, Math.round(baseLat + jitter));
        const peak = Math.round(mean + Math.random() * 80);
        slots.push({
          totalLatency: mean * count,
          peakLatency: peak,
          count
        });
      }
      map.set(dev.id, slots);
    });

    matrixDataRef.current = map;
  }, [devices]);

  // Subscribe to real-time packet stream to populate the current time slot
  useEffect(() => {
    const unsubscribe = telemetryEngine.subscribe((pkt: TelemetryPacket) => {
      setTotalArrivals((prev) => prev + 1);

      const map = matrixDataRef.current;
      const deviceSlots = map.get(pkt.deviceId);

      if (deviceSlots && deviceSlots.length > 0) {
        // Accumulate into the newest slot (last slot)
        const currentSlot = deviceSlots[deviceSlots.length - 1];
        currentSlot.totalLatency += pkt.latencyUs;
        currentSlot.count += 1;
        if (pkt.latencyUs > currentSlot.peakLatency) {
          currentSlot.peakLatency = pkt.latencyUs;
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Periodic roll of time slots (every SLOT_DURATION_MS, shift slots to the left)
  useEffect(() => {
    const interval = setInterval(() => {
      const map = matrixDataRef.current;
      map.forEach((slots, devId) => {
        // Shift left and append a fresh slot
        const dev = devices.find((d) => d.id === devId);
        const baseLat = dev ? dev.meanDecisionLatencyUs : 200;
        slots.shift();
        slots.push({
          totalLatency: baseLat,
          peakLatency: baseLat,
          count: 1
        });
      });
      // Force trigger D3 render
      renderD3Heatmap();
    }, SLOT_DURATION_MS);

    return () => clearInterval(interval);
  }, [devices, congestionThresholdUs, viewMetric]);

  // Transform matrix into flat cell array for D3
  const cells: CellData[] = useMemo(() => {
    const list: CellData[] = [];
    const map = matrixDataRef.current;

    devices.forEach((dev, devIndex) => {
      const slots = map.get(dev.id) || [];
      slots.forEach((slot, slotIndex) => {
        const meanLatency = slot.count > 0 ? Math.round(slot.totalLatency / slot.count) : dev.meanDecisionLatencyUs;
        const secondsAgo = (TIME_SLOTS - 1 - slotIndex) * (SLOT_DURATION_MS / 1000);
        const timeLabel = secondsAgo === 0 ? 'Now' : `-${secondsAgo}s`;

        list.push({
          deviceIndex: devIndex,
          deviceId: dev.id,
          deviceName: dev.name,
          timeSlot: slotIndex,
          timeLabel,
          meanLatencyUs: meanLatency,
          peakLatencyUs: slot.peakLatency || meanLatency,
          sampleCount: slot.count,
          isCongested: meanLatency >= congestionThresholdUs
        });
      });
    });

    return list;
  }, [devices, totalArrivals, congestionThresholdUs]);

  // Main D3 Rendering Function
  const renderD3Heatmap = () => {
    const svgEl = svgRef.current;
    const container = containerRef.current;
    if (!svgEl || !container) return;

    const width = container.clientWidth || 800;
    const height = Math.max(260, devices.length * 36 + 70);

    const margin = { top: 30, right: 25, bottom: 40, left: 190 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove(); // Clear previous render

    svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale: 24 Time Slots
    const xScale = d3
      .scaleBand<number>()
      .domain(d3.range(TIME_SLOTS))
      .range([0, innerWidth])
      .padding(0.08);

    // Y Scale: Devices
    const yScale = d3
      .scaleBand<string>()
      .domain(devices.map((d) => d.id))
      .range([0, innerHeight])
      .padding(0.12);

    // Color Scales:
    // When viewing Latency: nominal (dark cyan/slate) -> normal (<250μs cyan) -> warning (amber) -> spike (>350μs rose)
    const latencyColorScale = d3
      .scaleLinear<string>()
      .domain([80, 220, 320, 480])
      .range(['#082F49', '#06B6D4', '#F59E0B', '#F43F5E'])
      .clamp(true);

    // When viewing Throughput: count density
    const throughputColorScale = d3
      .scaleLinear<string>()
      .domain([1, 10, 25])
      .range(['#0F172A', '#0284C7', '#38BDF8'])
      .clamp(true);

    const activeColorScale = viewMetric === 'latency' ? latencyColorScale : throughputColorScale;

    // Render Grid Background Guidelines
    g.append('g')
      .selectAll('line.h-grid')
      .data(devices)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => (yScale(d.id) || 0) + yScale.bandwidth() / 2)
      .attr('y2', (d) => (yScale(d.id) || 0) + yScale.bandwidth() / 2)
      .attr('stroke', '#1E293B')
      .attr('stroke-dasharray', '2,2')
      .attr('stroke-width', 0.5);

    // Draw Heatmap Cells
    const cellGroups = g
      .selectAll<SVGGElement, CellData>('g.heat-cell')
      .data(cells)
      .enter()
      .append('g')
      .attr('class', 'heat-cell');

    cellGroups
      .append('rect')
      .attr('x', (d) => xScale(d.timeSlot) || 0)
      .attr('y', (d) => yScale(d.deviceId) || 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('rx', 3)
      .attr('ry', 3)
      .attr('fill', (d) => {
        const val = viewMetric === 'latency' ? d.meanLatencyUs : d.sampleCount;
        return activeColorScale(val);
      })
      .attr('stroke', (d) => (d.isCongested ? '#FDA4AF' : '#1E293B'))
      .attr('stroke-width', (d) => (d.isCongested ? 1.5 : 0.5))
      .style('cursor', 'pointer')
      .style('transition', 'fill 0.2s ease, stroke 0.2s ease')
      .on('mouseenter', function (event, d) {
        d3.select(this)
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', 2);

        const [xPos, yPos] = d3.pointer(event, containerRef.current);
        setTooltip({
          x: xPos + 12,
          y: yPos - 30,
          data: d
        });
      })
      .on('mousemove', function (event, d) {
        const [xPos, yPos] = d3.pointer(event, containerRef.current);
        setTooltip({
          x: xPos + 12,
          y: yPos - 30,
          data: d
        });
      })
      .on('mouseleave', function (event, d) {
        d3.select(this)
          .attr('stroke', d.isCongested ? '#FDA4AF' : '#1E293B')
          .attr('stroke-width', d.isCongested ? 1.5 : 0.5);
        setTooltip(null);
      })
      .on('click', function (_, d) {
        setSelectedCell(d);
        const targetDev = devices.find((dev) => dev.id === d.deviceId);
        if (targetDev && onSelectDevice) {
          onSelectDevice(targetDev);
        }
      });

    // Sub-millisecond cell value label on wide screens if space permits
    if (xScale.bandwidth() > 32) {
      cellGroups
        .append('text')
        .attr('x', (d) => (xScale(d.timeSlot) || 0) + xScale.bandwidth() / 2)
        .attr('y', (d) => (yScale(d.deviceId) || 0) + yScale.bandwidth() / 2 + 3.5)
        .attr('text-anchor', 'middle')
        .attr('font-size', '9px')
        .attr('font-family', 'var(--font-mono)')
        .attr('fill', (d) => (d.meanLatencyUs > 300 ? '#FFFFFF' : '#94A3B8'))
        .style('pointer-events', 'none')
        .text((d) => (viewMetric === 'latency' ? `${d.meanLatencyUs}` : `${d.sampleCount}`));
    }

    // Y Axis: Device Labels on Left
    const yAxisGroup = g.append('g').attr('class', 'y-axis');

    devices.forEach((dev) => {
      const yPos = (yScale(dev.id) || 0) + yScale.bandwidth() / 2;

      const rowLabel = yAxisGroup
        .append('g')
        .attr('transform', `translate(-12, ${yPos})`)
        .style('cursor', 'pointer')
        .on('click', () => onSelectDevice && onSelectDevice(dev));

      // Device Name
      rowLabel
        .append('text')
        .attr('text-anchor', 'end')
        .attr('dy', '-2px')
        .attr('font-size', '11px')
        .attr('font-weight', '600')
        .attr('fill', '#E2E8F0')
        .text(dev.name.length > 24 ? dev.name.slice(0, 22) + '…' : dev.name);

      // Protocol & Mean
      rowLabel
        .append('text')
        .attr('text-anchor', 'end')
        .attr('dy', '11px')
        .attr('font-size', '10px')
        .attr('font-family', 'var(--font-mono)')
        .attr('fill', '#64748B')
        .text(`${dev.protocol} · ${dev.meanDecisionLatencyUs}μs`);
    });

    // X Axis: Time Horizon Labels at Bottom
    const xAxisGroup = g.append('g').attr('transform', `translate(0, ${innerHeight + 6})`);

    const xTicksIndices = [0, 6, 12, 18, TIME_SLOTS - 1];
    xTicksIndices.forEach((idx) => {
      const secondsAgo = (TIME_SLOTS - 1 - idx) * (SLOT_DURATION_MS / 1000);
      const label = secondsAgo === 0 ? 'Live Ingest (Now)' : `-${secondsAgo}s`;

      xAxisGroup
        .append('text')
        .attr('x', (xScale(idx) || 0) + xScale.bandwidth() / 2)
        .attr('y', 14)
        .attr('text-anchor', idx === 0 ? 'start' : idx === TIME_SLOTS - 1 ? 'end' : 'middle')
        .attr('font-size', '10px')
        .attr('font-family', 'var(--font-mono)')
        .attr('fill', idx === TIME_SLOTS - 1 ? '#06B6D4' : '#64748B')
        .attr('font-weight', idx === TIME_SLOTS - 1 ? '700' : '400')
        .text(label);
    });

    // Highlight Column Border on Current Time Slot (Rightmost)
    g.append('rect')
      .attr('x', xScale(TIME_SLOTS - 1) || 0)
      .attr('y', 0)
      .attr('width', xScale.bandwidth())
      .attr('height', innerHeight)
      .attr('fill', 'none')
      .attr('stroke', '#06B6D4')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '3,2')
      .attr('rx', 3)
      .style('pointer-events', 'none');
  };

  // Re-render D3 whenever cells, dimensions, or filters change
  useEffect(() => {
    renderD3Heatmap();

    const handleResize = () => {
      renderD3Heatmap();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [cells, viewMetric, congestionThresholdUs]);

  // Aggregate Congestion Stats
  const congestedCount = cells.filter((c) => c.isCongested).length;
  const maxFleetLatency = cells.length ? Math.max(...cells.map((c) => c.peakLatencyUs)) : 0;
  const avgFleetLatency = cells.length
    ? Math.round(cells.reduce((acc, c) => acc + c.meanLatencyUs, 0) / cells.length)
    : 0;

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-4">
      {/* Heatmap Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-cyan-950/80 border border-cyan-800/60 text-cyan-400">
              <Activity className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-semibold text-slate-100 uppercase tracking-wider font-mono">
              Fleet Latency & Packet Arrival Heatmap
            </h2>
            <span className="text-xs text-slate-500 hidden sm:inline font-mono">
              · 48s Window · 24 Time Bins · d3.js Engine
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Real-time wire arrival distribution across wrapped IoT devices to identify backpressure, packet skew, and network jitter hotspots.
          </p>
        </div>

        {/* Controls: Metric Toggle & SLA Threshold Filter */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded bg-slate-900 border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setViewMetric('latency')}
              className={`px-2.5 py-1 rounded transition-colors ${
                viewMetric === 'latency'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Latency (μs)
            </button>
            <button
              onClick={() => setViewMetric('throughput')}
              className={`px-2.5 py-1 rounded transition-colors ${
                viewMetric === 'throughput'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Arrival Density
            </button>
          </div>

          {/* Congestion Threshold Selector */}
          <div className="flex items-center gap-2 rounded bg-slate-900/90 border border-slate-800 px-2.5 py-1 text-xs font-mono">
            <span className="text-slate-400 text-[11px]">SLA Breach:</span>
            <select
              value={congestionThresholdUs}
              onChange={(e) => setCongestionThresholdUs(Number(e.target.value))}
              className="bg-transparent text-cyan-400 font-bold focus:outline-none cursor-pointer"
            >
              <option value={250} className="bg-slate-900 text-slate-200">&gt; 250 μs (Strict)</option>
              <option value={350} className="bg-slate-900 text-slate-200">&gt; 350 μs (Target SLA)</option>
              <option value={450} className="bg-slate-900 text-slate-200">&gt; 450 μs (Relaxed)</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Ribbon & D3 Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono bg-[#080B11] p-3 rounded border border-slate-800/80">
        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <div>
            <span className="text-slate-500 uppercase text-[10px] block">Fleet Mean Latency</span>
            <span className="text-slate-100 font-bold tabular-nums text-xs">
              {avgFleetLatency} <span className="text-cyan-400 font-normal">μs</span>
            </span>
          </div>
          <div>
            <span className="text-slate-500 uppercase text-[10px] block">Peak Fleet Spike</span>
            <span className="text-amber-400 font-bold tabular-nums text-xs">
              {maxFleetLatency} <span className="text-slate-400 font-normal">μs</span>
            </span>
          </div>
          <div>
            <span className="text-slate-500 uppercase text-[10px] block">Congestion Hotspots</span>
            <span
              className={`font-bold tabular-nums text-xs ${
                congestedCount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {congestedCount} {congestedCount === 0 ? '· Nominal' : 'Cells Breached'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 uppercase text-[10px] block">Live Wire Samples</span>
            <span className="text-slate-200 font-bold tabular-nums text-xs">
              {totalArrivals.toLocaleString()} pkts
            </span>
          </div>
        </div>

        {/* Continuous Gradient Color Legend */}
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
          <span>80 μs</span>
          <div className="h-2.5 w-24 rounded bg-gradient-to-r from-[#082F49] via-[#06B6D4] via-[#F59E0B] to-[#F43F5E] border border-slate-700/60" />
          <span>&gt; 450 μs (Congested)</span>
        </div>
      </div>

      {/* D3 SVG Container with Relative Positioning for Tooltip */}
      <div ref={containerRef} className="relative w-full overflow-x-auto min-h-[260px]">
        <svg ref={svgRef} className="w-full h-auto block select-none" />

        {/* Hover Tooltip Overlay */}
        {tooltip && (
          <div
            className="pointer-events-none absolute z-30 rounded border border-slate-700 bg-[#0F172A]/95 p-2.5 shadow-xl backdrop-blur text-xs font-mono transition-transform duration-75 text-slate-200 min-w-[210px]"
            style={{
              left: `${Math.min(tooltip.x, (containerRef.current?.clientWidth || 800) - 230)}px`,
              top: `${Math.max(10, tooltip.y)}px`
            }}
          >
            <div className="border-b border-slate-800 pb-1.5 mb-1.5 flex justify-between items-center">
              <span className="text-slate-100 font-bold truncate max-w-[130px]">
                {tooltip.data.deviceName}
              </span>
              <span className="text-cyan-400 font-bold">
                {tooltip.data.timeLabel}
              </span>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Mean Latency:</span>
                <span
                  className={`font-bold tabular-nums ${
                    tooltip.data.meanLatencyUs >= congestionThresholdUs
                      ? 'text-rose-400'
                      : tooltip.data.meanLatencyUs > 250
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {tooltip.data.meanLatencyUs} μs
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Peak Sample:</span>
                <span className="text-slate-200 tabular-nums">
                  {tooltip.data.peakLatencyUs} μs
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Arrival Count:</span>
                <span className="text-slate-300 tabular-nums">
                  {tooltip.data.sampleCount} pkts
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-800/70">
                <span className="text-slate-400">Status:</span>
                <span
                  className={`font-semibold ${
                    tooltip.data.isCongested ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {tooltip.data.isCongested ? 'SLA EXCEEDED' : 'NOMINAL (< 350μs)'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <Info className="h-3 w-3 text-cyan-400" />
          <span>Click any row or cell to inspect the device wrapper or calibrate DMA buffer settings.</span>
        </div>
        <span className="text-slate-600">Updated every 2s in lockstep with MQTT bus telemetry</span>
      </div>
    </div>
  );
};
