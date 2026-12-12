import React, { useState, useEffect } from 'react';
import { DeviceWrapper, ProtocolType, RegisterMapItem, PQCCipherSuite } from '../types';
import { Layers, Plus, Settings, Search, CheckCircle, RefreshCw, X, Shield, Cpu, Sliders, HeartPulse, Activity, BrainCircuit } from 'lucide-react';
import { calculateDeviceHealth } from '../utils/healthScore';
import { FleetLatencyHeatmap } from '../components/FleetLatencyHeatmap';
import { PredictiveThresholdSimulator } from '../components/PredictiveThresholdSimulator';

interface HardwareWrappersViewProps {
  devices: DeviceWrapper[];
  onUpdateDevice: (updated: DeviceWrapper) => void;
  onAddDevice: (newDevice: DeviceWrapper) => void;
  selectedDeviceForConfig: DeviceWrapper | null;
  setSelectedDeviceForConfig: (device: DeviceWrapper | null) => void;
}

export const HardwareWrappersView: React.FC<HardwareWrappersViewProps> = ({
  devices,
  onUpdateDevice,
  onAddDevice,
  selectedDeviceForConfig,
  setSelectedDeviceForConfig
}) => {
  const [filterProtocol, setFilterProtocol] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState<boolean>(false);
  const [now, setNow] = useState<number>(Date.now());
  const [analyticsView, setAnalyticsView] = useState<'ml-forecast' | 'heatmap' | 'both'>('ml-forecast');

  // Continuously refresh relative heartbeat timestamps in real time
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // New Device Form State
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceModel, setNewDeviceModel] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');
  const [newProtocol, setNewProtocol] = useState<ProtocolType>('Modbus TCP');
  const [newEndpoint, setNewEndpoint] = useState('10.240.16.20:502');
  const [newSamplingHz, setNewSamplingHz] = useState(1000);
  const [newPqcSuite, setNewPqcSuite] = useState<PQCCipherSuite>('ML-KEM-1024 + AES-256-GCM');

  // Filtered devices
  const filteredDevices = devices.filter((d) => {
    const matchesProto = filterProtocol === 'all' || d.protocol.toLowerCase().includes(filterProtocol.toLowerCase());
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.endpoint.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesProto && matchesSearch;
  });

  const handleEnrollDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceName.trim()) return;

    const newDev: DeviceWrapper = {
      id: `dev-custom-${Date.now()}`,
      name: newDeviceName,
      model: newDeviceModel || 'Generic IoT Terminal',
      manufacturer: newManufacturer || 'ZeroLabz Industrial Node',
      deviceType: 'Multi-Sensor Array',
      protocol: newProtocol,
      endpoint: newEndpoint,
      status: 'online',
      samplingRateHz: newSamplingHz,
      edgeCluster: 'ZeroLabz Baremetal (Plant Alpha)',
      pqcCipherSuite: newPqcSuite,
      pqcKeyFingerprint: `0x${Math.random().toString(16).slice(2, 6)}..${Math.random().toString(16).slice(2, 6)} (Kyber-1024)`,
      registers: [
        { id: 'reg-c1', registerAddress: 40001, registerType: 'Holding Register', name: 'Primary Process Variable', dataType: 'float32', scale: 0.1, unit: 'units', currentValue: 24.5 },
        { id: 'reg-c2', registerAddress: 40003, registerType: 'Holding Register', name: 'Ambient Temperature', dataType: 'float32', scale: 0.1, unit: '°C', currentValue: 32.1 }
      ],
      meanDecisionLatencyUs: Math.floor(140 + Math.random() * 90),
      packetRateMsgsSec: Math.floor(newSamplingHz * 1.2),
      bufferOverrunPolicy: 'Backpressure Hold',
      firmwareVersion: 'v1.0.0-pqc-edge',
      lastHeartbeatMs: Date.now(),
      uptimePct: 99.95,
      telemetry: {
        temperature: 32.1,
        vibrationRms: 0.85,
        pressureKpa: 101.3,
        actuatorDutyPct: 50.0,
        voltageV: 24.0
      }
    };

    onAddDevice(newDev);
    setIsEnrollModalOpen(false);
    // Reset form
    setNewDeviceName('');
    setNewDeviceModel('');
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            ZeroLabz Hardware Device Wrapper Engine
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Encapsulate legacy and modern industrial field equipment into unified event-driven reactive micro-nodes with zero hardware modification.
          </p>
        </div>

        <button
          onClick={() => setIsEnrollModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Enroll IoT Hardware</span>
        </button>
      </div>

      {/* Architecture Spotlight Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-lg border border-slate-800 bg-[#0B0F19] p-5">
        <div className="lg:col-span-8 space-y-3">
          <div className="text-xs uppercase tracking-wider text-cyan-400 font-semibold font-mono">
            Hardware Abstraction Layer (HAL) Architecture
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            Universal Protocol Harmonization with Quantum-Safe Attestation
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Legacy programmable logic controllers and analog field transducers operate across disparate physical buses (RS-485, CAN 2.0B, Ethernet/IP, industrial fieldbuses). The ZeroLabz wrapper driver layer intercepts register polling at the kernel level, assigns hardware security module (HSM) post-quantum identity certificates, and streams normalized JSON/CBOR event vectors directly to local deterministic rings and cloud MQTT brokers with sub-millisecond execution fidelity.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Kernel Latency</span>
              <span className="text-emerald-400 font-bold font-mono text-sm">&lt; 180 μs</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Protocol Support</span>
              <span className="text-slate-200 font-bold font-mono text-sm">8 Standards</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Crypto Standard</span>
              <span className="text-cyan-400 font-bold font-mono text-sm">ML-KEM-1024</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Buffer Policy</span>
              <span className="text-indigo-400 font-bold font-mono text-sm">Lock-Free Ring</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex items-center justify-center">
          <div className="relative w-full h-44 rounded-md overflow-hidden border border-slate-800 bg-[#080B11] group">
            <img
              src="/src/assets/images/zerolabz_edge_hardware_node_1791291017013.jpg"
              alt="ZeroLabz Edge Gateway Hardware Enclosure"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              referrerPolicy="no-referrer"
              onError={(e) => {
                // Graceful fallback container
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080B11] via-transparent to-transparent opacity-80" />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-slate-300 px-2 py-1 bg-[#080B11]/80 backdrop-blur rounded border border-slate-800/80">
              <span className="font-mono text-cyan-300">ZL-EDGE-2000 HAL</span>
              <span className="text-slate-400">DIN Rail Industrial</span>
            </div>
          </div>
        </div>
      </div>

      {/* Telemetry Diagnostics & Machine Learning Predictive Intelligence Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-4 w-4 text-cyan-400" />
            <span className="text-xs uppercase tracking-wider font-mono font-bold text-slate-200">
              Edge Intelligence & Fleet Diagnostics Engine
            </span>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded bg-slate-900 border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setAnalyticsView('ml-forecast')}
              className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${
                analyticsView === 'ml-forecast'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ML Threshold Forecaster
            </button>
            <button
              onClick={() => setAnalyticsView('heatmap')}
              className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${
                analyticsView === 'heatmap'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Fleet Congestion Heatmap
            </button>
            <button
              onClick={() => setAnalyticsView('both')}
              className={`px-3 py-1 rounded transition-colors whitespace-nowrap ${
                analyticsView === 'both'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dual View (Both)
            </button>
          </div>
        </div>

        {/* Machine Learning Model Simulator */}
        {(analyticsView === 'ml-forecast' || analyticsView === 'both') && (
          <PredictiveThresholdSimulator
            devices={devices}
            selectedDeviceForConfig={selectedDeviceForConfig}
            onSelectDeviceForConfig={setSelectedDeviceForConfig}
          />
        )}

        {/* Real-time D3-based Latency & Packet Arrival Heatmap across Device Fleet */}
        {(analyticsView === 'heatmap' || analyticsView === 'both') && (
          <FleetLatencyHeatmap
            devices={devices}
            onSelectDevice={setSelectedDeviceForConfig}
          />
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Protocol filter segmented controls */}
        <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          {['all', 'Modbus', 'CANopen', 'EtherCAT', 'PROFINET'].map((proto) => (
            <button
              key={proto}
              onClick={() => setFilterProtocol(proto)}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap font-medium ${
                filterProtocol === proto
                  ? 'bg-slate-800 text-cyan-400 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {proto === 'all' ? 'All Protocols' : proto}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by device, model, bus endpoint..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#0B0F19] border border-slate-800 rounded text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDevices.map((device) => {
          const health = calculateDeviceHealth(device, now);
          return (
            <div
              key={device.id}
              className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4 flex flex-col justify-between hover:border-slate-700 transition-colors"
            >
              <div>
                {/* Header with small status indicator color-coded by lastHeartbeatMs */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-100 truncate">
                      {device.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="text-cyan-400">{device.protocol}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{device.model}</span>
                    </div>
                  </div>

                  {/* Status Indicator color-coded by lastHeartbeatMs */}
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-mono shrink-0"
                    title={`Heartbeat freshness: ${health.heartbeatLabel}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        health.heartbeatColor === 'emerald'
                          ? 'bg-emerald-400 ring-2 ring-emerald-400/25 animate-pulse'
                          : health.heartbeatColor === 'amber'
                          ? 'bg-amber-400 ring-2 ring-amber-400/25'
                          : 'bg-rose-500 ring-2 ring-rose-500/25'
                      }`}
                    />
                    <span
                      className={`font-semibold uppercase ${
                        health.heartbeatColor === 'emerald'
                          ? 'text-emerald-400'
                          : health.heartbeatColor === 'amber'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {health.heartbeatStatus}
                    </span>
                    <span className="text-slate-500 text-[10px] hidden sm:inline tabular-nums">
                      · {health.heartbeatLabel}
                    </span>
                  </div>
                </div>

                {/* Health Score calculated from average latency and uptime metrics */}
                <div className="mt-3 rounded bg-[#080B11] border border-slate-800/80 p-2.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 flex items-center gap-1.5 font-semibold text-[11px]">
                      <HeartPulse className="h-3.5 w-3.5 text-cyan-400" />
                      <span>HEALTH SCORE</span>
                    </span>
                    <span
                      className={`font-bold tabular-nums text-xs ${
                        health.score >= 90
                          ? 'text-emerald-400'
                          : health.score >= 80
                          ? 'text-cyan-400'
                          : health.score >= 65
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {health.score} / 100 ({health.grade})
                    </span>
                  </div>

                  {/* Visual meter bar */}
                  <div className="mt-2 w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800/60">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        health.score >= 90
                          ? 'bg-emerald-400'
                          : health.score >= 80
                          ? 'bg-cyan-400'
                          : health.score >= 65
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${health.score}%` }}
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>Uptime: <strong className="text-slate-300 tabular-nums">{health.uptimePct.toFixed(2)}%</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Avg Latency: <strong className="text-slate-300 tabular-nums">{device.meanDecisionLatencyUs} μs</strong></span>
                  </div>
                </div>

                {/* Endpoint & Cluster metadata - Zero-Pill discipline */}
                <div className="mt-3 text-xs text-slate-400 space-y-1 border-t border-slate-800/80 pt-2 font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Bus Endpoint:</span>
                    <span className="text-slate-300 truncate max-w-[170px]">{device.endpoint}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Edge Cluster:</span>
                    <span className="text-slate-300 truncate max-w-[170px]">{device.edgeCluster}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PQC Standard:</span>
                    <span className="text-cyan-400 truncate max-w-[170px]">{device.pqcCipherSuite}</span>
                  </div>
                </div>

                {/* Mapped Registers Mini Summary */}
                <div className="mt-3 rounded bg-[#080B11] border border-slate-800/60 p-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5 text-slate-400">
                    <span>HAL REGISTER MAP</span>
                    <span>{device.registers.length} BINDINGS</span>
                  </div>
                  <div className="space-y-1">
                    {device.registers.slice(0, 3).map((reg) => (
                      <div key={reg.id} className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400 truncate max-w-[150px]">{reg.name}</span>
                        <span className="text-slate-200 tabular-nums">
                          {reg.currentValue} {reg.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Actions & Latency */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono block">Decision Latency</span>
                  <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                    {device.meanDecisionLatencyUs} μs
                  </span>
                </div>

                <button
                  onClick={() => setSelectedDeviceForConfig(device)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 rounded transition-colors"
                >
                  <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Configure Settings</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Remote Device Settings Modal */}
      {selectedDeviceForConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-lg border border-slate-800 bg-[#0B0F19] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedDeviceForConfig(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-100">
                Remote Device Configuration & HAL Calibration
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                <span className="text-cyan-400">{selectedDeviceForConfig.name}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedDeviceForConfig.protocol}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedDeviceForConfig.endpoint}</span>
              </div>
            </div>

            {/* Settings Form */}
            <div className="mt-4 space-y-4">
              {/* Real-time Health Score & Heartbeat Diagnostics Banner */}
              {(() => {
                const modalHealth = calculateDeviceHealth(selectedDeviceForConfig, now);
                return (
                  <div className="rounded border border-slate-800/80 bg-[#080B11] p-3 text-xs font-mono">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-slate-400 flex items-center gap-1.5 font-semibold text-[11px]">
                        <HeartPulse className="h-3.5 w-3.5 text-cyan-400" />
                        <span>LIVE DEVICE HEALTH & HEARTBEAT DIAGNOSTIC</span>
                      </span>
                      <span
                        className={`font-bold tabular-nums text-xs ${
                          modalHealth.score >= 90
                            ? 'text-emerald-400'
                            : modalHealth.score >= 80
                            ? 'text-cyan-400'
                            : modalHealth.score >= 65
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {modalHealth.score} / 100 ({modalHealth.grade})
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/60 text-[11px]">
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase">Last Heartbeat</span>
                        <span className="flex items-center gap-1.5 text-slate-200 mt-0.5">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              modalHealth.heartbeatColor === 'emerald'
                                ? 'bg-emerald-400 animate-pulse'
                                : modalHealth.heartbeatColor === 'amber'
                                ? 'bg-amber-400'
                                : 'bg-rose-500'
                            }`}
                          />
                          <span className="tabular-nums font-semibold">
                            {modalHealth.heartbeatStatus} ({modalHealth.heartbeatLabel})
                          </span>
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase">Calculated Uptime</span>
                        <span className="text-emerald-400 font-bold tabular-nums mt-0.5 block">
                          {modalHealth.uptimePct.toFixed(2)}% ({modalHealth.uptimeScore} pts)
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase">Decision Latency</span>
                        <span className="text-cyan-400 font-bold tabular-nums mt-0.5 block">
                          {selectedDeviceForConfig.meanDecisionLatencyUs} μs ({modalHealth.latencyScore} pts)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Sampling Rate Slider */}
              <div className="rounded border border-slate-800/80 bg-[#080B11] p-3">
                <div className="flex items-center justify-between text-xs font-mono mb-2">
                  <label className="text-slate-300 font-semibold">Sampling Frequency (Hz):</label>
                  <span className="text-cyan-400 font-bold tabular-nums">
                    {selectedDeviceForConfig.samplingRateHz} Hz ({(1000 / selectedDeviceForConfig.samplingRateHz).toFixed(2)} ms period)
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="10000"
                  step="50"
                  value={selectedDeviceForConfig.samplingRateHz}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const updated = {
                      ...selectedDeviceForConfig,
                      samplingRateHz: val,
                      packetRateMsgsSec: Math.floor(val * 1.2)
                    };
                    setSelectedDeviceForConfig(updated);
                    onUpdateDevice(updated);
                  }}
                  className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>50 Hz (Low Power)</span>
                  <span>1,000 Hz (Standard PLC)</span>
                  <span>10,000 Hz (Turbine Fast DMA)</span>
                </div>
              </div>

              {/* Buffer Overrun Policy & Cipher Suite */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded border border-slate-800/80 bg-[#080B11] p-3">
                  <label className="text-xs font-mono text-slate-300 font-semibold block mb-1.5">
                    Buffer Overrun Policy:
                  </label>
                  <select
                    value={selectedDeviceForConfig.bufferOverrunPolicy}
                    onChange={(e) => {
                      const updated = {
                        ...selectedDeviceForConfig,
                        bufferOverrunPolicy: e.target.value as any
                      };
                      setSelectedDeviceForConfig(updated);
                      onUpdateDevice(updated);
                    }}
                    className="w-full text-xs font-mono bg-[#0B0F19] border border-slate-700 rounded p-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Backpressure Hold">Backpressure Hold (Guaranteed Zero-Loss)</option>
                    <option value="Drop Oldest">Drop Oldest (Lowest Jitter Horizon)</option>
                    <option value="Drop Newest">Drop Newest (Prioritize In-Flight)</option>
                  </select>
                </div>

                <div className="rounded border border-slate-800/80 bg-[#080B11] p-3">
                  <label className="text-xs font-mono text-slate-300 font-semibold block mb-1.5">
                    PQC Cipher Standard:
                  </label>
                  <select
                    value={selectedDeviceForConfig.pqcCipherSuite}
                    onChange={(e) => {
                      const updated = {
                        ...selectedDeviceForConfig,
                        pqcCipherSuite: e.target.value as any
                      };
                      setSelectedDeviceForConfig(updated);
                      onUpdateDevice(updated);
                    }}
                    className="w-full text-xs font-mono bg-[#0B0F19] border border-slate-700 rounded p-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="ML-KEM-1024 + AES-256-GCM">ML-KEM-1024 + AES-256-GCM (NIST FIPS 203)</option>
                    <option value="Hybrid X25519+ML-KEM-1024">Hybrid X25519 + ML-KEM-1024</option>
                    <option value="ML-DSA-87 Attestation">ML-DSA-87 Attestation (FIPS 204)</option>
                    <option value="Falcon-1024 + ChaCha20">Falcon-1024 + ChaCha20</option>
                  </select>
                </div>
              </div>

              {/* Register Mapping Table */}
              <div className="rounded border border-slate-800/80 bg-[#080B11] p-3">
                <div className="flex items-center justify-between text-xs font-mono mb-2">
                  <span className="text-slate-300 font-semibold">Active Register Mappings:</span>
                  <span className="text-slate-500">{selectedDeviceForConfig.registers.length} mapped</span>
                </div>
                <div className="divide-y divide-slate-800/60 max-h-40 overflow-y-auto">
                  {selectedDeviceForConfig.registers.map((reg) => (
                    <div key={reg.id} className="py-2 flex items-center justify-between text-xs font-mono">
                      <div>
                        <span className="text-cyan-400">{reg.registerType} {reg.registerAddress}</span>
                        <span className="text-slate-400 ml-2">({reg.name})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">Scale: {reg.scale}</span>
                        <span className="text-emerald-400 font-bold tabular-nums">
                          {reg.currentValue} {reg.unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    const updated = {
                      ...selectedDeviceForConfig,
                      pqcKeyFingerprint: `0x${Math.random().toString(16).slice(2, 6)}..${Math.random().toString(16).slice(2, 6)} (Kyber-1024 Re-keyed)`
                    };
                    setSelectedDeviceForConfig(updated);
                    onUpdateDevice(updated);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-950/60 border border-cyan-800 rounded hover:bg-cyan-900/60 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Rotate Post-Quantum Keypair</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDeviceForConfig(null)}
                  className="px-4 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors"
                >
                  Save & Apply Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enroll New Hardware Modal */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-lg border border-slate-800 bg-[#0B0F19] p-6 shadow-2xl">
            <button
              onClick={() => setIsEnrollModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-100">
                Enroll New IoT Hardware Device
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Generate ZeroLabz HAL wrapper driver and post-quantum certificate.
              </p>
            </div>

            <form onSubmit={handleEnrollDevice} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Device Name</label>
                <input
                  type="text"
                  required
                  value={newDeviceName}
                  onChange={(e) => setNewDeviceName(e.target.value)}
                  placeholder="e.g. Omron NX1P2 Micro-PLC Line #3"
                  className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Hardware Model</label>
                  <input
                    type="text"
                    value={newDeviceModel}
                    onChange={(e) => setNewDeviceModel(e.target.value)}
                    placeholder="e.g. NX1P2-9024DT"
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Protocol Bus</label>
                  <select
                    value={newProtocol}
                    onChange={(e) => setNewProtocol(e.target.value as ProtocolType)}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Modbus TCP">Modbus TCP</option>
                    <option value="Modbus RTU">Modbus RTU (RS-485)</option>
                    <option value="CANopen">CANopen</option>
                    <option value="EtherCAT">EtherCAT</option>
                    <option value="PROFINET">PROFINET</option>
                    <option value="OPC UA">OPC UA</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Endpoint (IP:Port or Serial)</label>
                  <input
                    type="text"
                    value={newEndpoint}
                    onChange={(e) => setNewEndpoint(e.target.value)}
                    placeholder="10.240.16.20:502"
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Sampling Rate (Hz)</label>
                  <input
                    type="number"
                    min="10"
                    max="10000"
                    value={newSamplingHz}
                    onChange={(e) => setNewSamplingHz(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Post-Quantum Cryptographic Suite</label>
                <select
                  value={newPqcSuite}
                  onChange={(e) => setNewPqcSuite(e.target.value as PQCCipherSuite)}
                  className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="ML-KEM-1024 + AES-256-GCM">ML-KEM-1024 + AES-256-GCM (NIST FIPS 203)</option>
                  <option value="Hybrid X25519+ML-KEM-1024">Hybrid X25519 + ML-KEM-1024</option>
                  <option value="Falcon-1024 + ChaCha20">Falcon-1024 + ChaCha20</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEnrollModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors"
                >
                  Deploy Device Wrapper
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
