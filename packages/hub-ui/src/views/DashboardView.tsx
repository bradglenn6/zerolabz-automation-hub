import React from 'react';
import { TelemetryPacket, CloudNodeCluster, DeviceWrapper } from '../types';
import { SensorWaveformChart } from '../components/SensorWaveformChart';
import { Cpu, ShieldCheck, Activity, Layers, ArrowUpRight, AlertTriangle, RefreshCw } from 'lucide-react';

interface DashboardViewProps {
  devices: DeviceWrapper[];
  clusters: CloudNodeCluster[];
  recentPackets: TelemetryPacket[];
  isStreaming: boolean;
  onSelectDevice: (device: DeviceWrapper) => void;
  onNavigateToTab: (tab: any) => void;
  onInjectFault: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  devices,
  clusters,
  recentPackets,
  isStreaming,
  onSelectDevice,
  onNavigateToTab,
  onInjectFault
}) => {
  const latestPacket = recentPackets[0] || null;

  // Aggregate stats
  const totalIngressRate = clusters.reduce((acc, c) => acc + c.ingressMsgSec, 0);
  const avgLatencyUs = Math.round(
    devices.reduce((acc, d) => acc + d.meanDecisionLatencyUs, 0) / devices.length
  );
  const onlineCount = devices.filter((d) => d.status === 'online').length;

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            Industrial Telemetry & Edge Orchestration Hub
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            ZeroLabz event-driven ecosystem wrapping industrial IoT hardware with post-quantum encrypted MQTT channels.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onInjectFault}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-300 bg-amber-950/60 border border-amber-800/80 rounded hover:bg-amber-900/60 transition-colors whitespace-nowrap"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>Simulate Anomaly Spike</span>
          </button>
          <button
            onClick={() => onNavigateToTab('orchestrator')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors whitespace-nowrap"
          >
            <span>Orchestration Rules</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Metric Cards Grid - 60-30-10 palette, tabular nums */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>Global Ingestion Rate</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-slate-100">
              {totalIngressRate.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-cyan-400">msg/sec</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>Aggregated across 4 cloud & edge clusters</span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>Mean Decision Latency</span>
            <Cpu className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-emerald-400">
              {avgLatencyUs}
            </span>
            <span className="text-xs font-mono text-emerald-500">μs (sub-ms)</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>Target budget: &lt; 350 μs · 100% SLA pass</span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>PQC Cryptographic State</span>
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-cyan-400">
              ML-KEM-1024
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>FIPS 203 / 204 Kyber + Dilithium tunnels</span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium uppercase tracking-wider">
            <span>Wrapped Edge Hardware</span>
            <Layers className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono-tabular text-slate-100">
              {onlineCount} / {devices.length}
            </span>
            <span className="text-xs font-mono text-emerald-400">100% Online</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span>Modbus, CANopen, EtherCAT, PROFINET</span>
          </div>
        </div>
      </div>

      {/* Real-time Oscilloscope & Waveform Chart */}
      <SensorWaveformChart latestPacket={latestPacket} isStreaming={isStreaming} />

      {/* Multi-Cloud Federation & Edge Topology Strip */}
      <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-200">
              Multi-Cloud & Edge Cluster Topology
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              · Decentralized Failover Fabric
            </span>
          </div>
          <span className="text-xs font-mono text-cyan-400">
            Active Tunnels: 4 / 4 Secured
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {clusters.map((cluster) => (
            <div
              key={cluster.id}
              className="rounded border border-slate-800/90 bg-[#080B11] p-3 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200 truncate">
                  {cluster.name}
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              </div>
              <div className="mt-1 text-xs text-slate-400 truncate">
                {cluster.region}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-slate-800/60">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Nodes</span>
                  <span className="text-slate-200 font-bold">{cluster.nodeCount}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Latency</span>
                  <span className="text-emerald-400 font-bold">{cluster.meanLatencyUs} μs</span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>Ingress:</span>
                <span className="font-mono text-cyan-400">
                  {cluster.ingressMsgSec.toLocaleString()} msg/s
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two Column Layout: Wrapped Devices Quick Overview + Live Telemetry Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Enrolled Hardware Devices Table */}
        <div className="lg:col-span-6 rounded-lg border border-slate-800 bg-[#0B0F19] p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-200">
                Wrapped IoT Hardware Fleet
              </h2>
              <p className="text-xs text-slate-500">
                Hardware Abstraction Layer (HAL) with real-time register mapping
              </p>
            </div>
            <button
              onClick={() => onNavigateToTab('wrappers')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              View Full Fleet →
            </button>
          </div>

          <div className="mt-3 divide-y divide-slate-800/60 overflow-hidden">
            {devices.slice(0, 4).map((device) => (
              <div
                key={device.id}
                onClick={() => onSelectDevice(device)}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-900/40 px-2 rounded cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {device.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span>{device.protocol}</span>
                    <span aria-hidden="true">·</span>
                    <span>{device.samplingRateHz} Hz</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{device.endpoint}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-mono font-bold text-emerald-400 block tabular-nums">
                    {device.meanDecisionLatencyUs} μs
                  </span>
                  <span className="text-[10px] text-slate-500 uppercase font-mono">
                    {device.registers.length} Registers
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live MQTT Telemetry Feed */}
        <div className="lg:col-span-6 rounded-lg border border-slate-800 bg-[#0B0F19] p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-200">
                MQTT Event Ingestion Stream
              </h2>
              <p className="text-xs text-slate-500">
                Wire-speed encrypted event distribution
              </p>
            </div>
            <button
              onClick={() => onNavigateToTab('mqtt')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Topic Inspector →
            </button>
          </div>

          <div className="mt-3 space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {recentPackets.slice(0, 7).map((pkt) => (
              <div
                key={pkt.id}
                className="flex items-center justify-between gap-3 p-2 rounded bg-[#080B11] border border-slate-800/60 text-xs font-mono"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span className="text-cyan-400 truncate">{pkt.topic}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {JSON.stringify(pkt.payload).slice(0, 50)}...
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="flex items-center justify-end gap-1 text-[10px] text-slate-400">
                    <span>QoS {pkt.qos}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-bold tabular-nums">
                      {pkt.latencyUs} μs
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-600">
                    {new Date(pkt.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
