import React, { useState, useEffect } from 'react';
import { DeviceWrapper, TelemetryPacket, WorkflowRule, CloudNodeCluster } from './types';
import { INITIAL_DEVICES, INITIAL_WORKFLOWS, INITIAL_CLUSTERS } from './services/initialData';
import { telemetryEngine } from './services/telemetryEngine';
import { Navbar, TabType } from './components/Navbar';
import { LiveModbusPanel } from './components/LiveModbusPanel';
import { DashboardView } from './views/DashboardView';
import { HardwareWrappersView } from './views/HardwareWrappersView';
import { MqttStreamView } from './views/MqttStreamView';
import { OrchestratorView } from './views/OrchestratorView';
import { BenchmarksView } from './views/BenchmarksView';
import { PqcSecurityView } from './views/PqcSecurityView';
import { ApiExplorerView } from './views/ApiExplorerView';
import { ShieldCheck, Cpu, ArrowUpRight } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [devices, setDevices] = useState<DeviceWrapper[]>(INITIAL_DEVICES);
  const [workflows, setWorkflows] = useState<WorkflowRule[]>(INITIAL_WORKFLOWS);
  const [clusters, setClusters] = useState<CloudNodeCluster[]>(INITIAL_CLUSTERS);
  const [recentPackets, setRecentPackets] = useState<TelemetryPacket[]>([]);
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [packetCount, setPacketCount] = useState<number>(0);
  const [selectedDeviceForConfig, setSelectedDeviceForConfig] = useState<DeviceWrapper | null>(null);
  const [activeToast, setActiveToast] = useState<{ title: string; desc: string; type: 'info' | 'warn' } | null>(null);

  // Subscribe to real-time telemetry stream
  useEffect(() => {
    const unsubscribe = telemetryEngine.subscribe((packet) => {
      setRecentPackets((prev) => [packet, ...prev.slice(0, 49)]);
      setPacketCount(telemetryEngine.getPacketCount());

      // Update device live telemetry & check if any critical rules trip
      setDevices((prevDevs) =>
        prevDevs.map((d) => {
          if (d.id === packet.deviceId) {
            return {
              ...d,
              lastHeartbeatMs: packet.timestamp,
              meanDecisionLatencyUs: packet.latencyUs,
              telemetry: {
                ...d.telemetry,
                ...(packet.payload.coreTempC ? { temperature: packet.payload.coreTempC } : {}),
                ...(packet.payload.vibePeakUm ? { vibrationRms: packet.payload.vibePeakUm } : {}),
                ...(packet.payload.busPressureBar ? { pressureKpa: packet.payload.busPressureBar * 100 } : {})
              }
            };
          }
          return d;
        })
      );
    });

    return () => unsubscribe();
  }, []);

  const handleToggleStreaming = () => {
    const running = telemetryEngine.toggle();
    setIsStreaming(running);
  };

  const handlePublishPacket = (custom: Partial<TelemetryPacket>) => {
    const pkt = telemetryEngine.injectPacket(custom);
    triggerToast('Wire Frame Ingested', `Published to ${pkt.topic} with QoS ${pkt.qos}`, 'info');
  };

  const handleInjectFault = () => {
    // Inject a severe temperature excursion to trip the sub-ms rule
    telemetryEngine.injectPacket({
      topic: 'zerolabz/plant-alpha/plc-01/trip_monitor',
      deviceId: 'dev-plc-01',
      deviceName: 'Siemens S7-1500 Controller',
      protocol: 'PROFINET',
      qos: 2,
      latencyUs: 148,
      payload: {
        coreTempC: 98.4,
        coolantFlowLpm: 12.1,
        busPressureBar: 7.82,
        tripConditionFired: 'CRITICAL_THERMAL_EXCURSION'
      }
    });

    triggerToast(
      'Sub-ms Trip Safeguard Fired',
      'dev-plc-01 reached 98.4°C. Valve override dispatched in 148 μs (< 350 μs SLA).',
      'warn'
    );
  };

  const triggerToast = (title: string, desc: string, type: 'info' | 'warn' = 'info') => {
    setActiveToast({ title, desc, type });
    setTimeout(() => {
      setActiveToast(null);
    }, 4500);
  };

  const handleAddDevice = (newDev: DeviceWrapper) => {
    setDevices((prev) => [newDev, ...prev]);
    triggerToast('Hardware Wrapper Deployed', `${newDev.name} registered on ${newDev.protocol}`, 'info');
  };

  const handleUpdateDevice = (updated: DeviceWrapper) => {
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    triggerToast('Settings Applied', `Updated parameters for ${updated.name}`, 'info');
  };

  const handleAddWorkflow = (rule: WorkflowRule) => {
    setWorkflows((prev) => [rule, ...prev]);
    triggerToast('Pipeline Deployed', `Active rule: ${rule.name} (< ${rule.slaUs} μs)`, 'info');
  };

  const handleToggleWorkflow = (id: string) => {
    setWorkflows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w))
    );
  };

  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Bar Contract (Brand, Nav, Actions) */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isStreaming={isStreaming}
        onToggleStreaming={handleToggleStreaming}
        onOpenQuickBench={() => setActiveTab('benchmarks')}
        packetCount={packetCount}
      />

      {/* Main Viewport Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
      <div className="mb-6"><LiveModbusPanel /></div>
        {activeTab === 'overview' && (
          <DashboardView
            devices={devices}
            clusters={clusters}
            recentPackets={recentPackets}
            isStreaming={isStreaming}
            onSelectDevice={(device) => {
              setSelectedDeviceForConfig(device);
              setActiveTab('wrappers');
            }}
            onNavigateToTab={(tab) => setActiveTab(tab)}
            onInjectFault={handleInjectFault}
          />
        )}

        {activeTab === 'wrappers' && (
          <HardwareWrappersView
            devices={devices}
            onUpdateDevice={handleUpdateDevice}
            onAddDevice={handleAddDevice}
            selectedDeviceForConfig={selectedDeviceForConfig}
            setSelectedDeviceForConfig={setSelectedDeviceForConfig}
          />
        )}

        {activeTab === 'mqtt' && (
          <MqttStreamView
            packets={recentPackets}
            isStreaming={isStreaming}
            onToggleStreaming={handleToggleStreaming}
            onPublishPacket={handlePublishPacket}
          />
        )}

        {activeTab === 'orchestrator' && (
          <OrchestratorView
            workflows={workflows}
            devices={devices}
            onToggleWorkflow={handleToggleWorkflow}
            onAddWorkflow={handleAddWorkflow}
          />
        )}

        {activeTab === 'benchmarks' && (
          <BenchmarksView
            onNotifyRanBench={() => triggerToast('Benchmark Completed', 'All 4 sub-ms categories verified against SLA target.', 'info')}
          />
        )}

        {activeTab === 'pqc' && <PqcSecurityView />}

        {activeTab === 'api' && <ApiExplorerView />}
      </main>

      {/* System Toast Notification */}
      {activeToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md rounded-lg border border-slate-700 bg-[#0F172A] p-4 shadow-xl transition-all">
          <div className="flex items-start gap-3">
            <div
              className={`p-1.5 rounded ${
                activeToast.type === 'warn'
                  ? 'bg-amber-950 text-amber-400 border border-amber-800'
                  : 'bg-cyan-950 text-cyan-400 border border-cyan-800'
              }`}
            >
              {activeToast.type === 'warn' ? <Cpu className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
                {activeToast.title}
              </h4>
              <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                {activeToast.desc}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quiet, Anti-Slop Footer */}
      <footer className="border-t border-slate-900 bg-[#06090E] text-slate-500 text-xs py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
          <div>
            <span>ZeroLabz Industrial Automation Platform</span>
            <span className="mx-2 text-slate-700" aria-hidden="true">·</span>
            <span>NIST FIPS 203 ML-KEM-1024</span>
            <span className="mx-2 text-slate-700" aria-hidden="true">·</span>
            <span>Sub-Millisecond Edge Engine</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={() => setActiveTab('api')}
              className="hover:text-slate-300 transition-colors"
            >
              REST & MQTT API
            </button>
            <button
              onClick={() => setActiveTab('benchmarks')}
              className="hover:text-slate-300 transition-colors"
            >
              Latency SLA Docs
            </button>
            <button
              onClick={() => setActiveTab('pqc')}
              className="hover:text-slate-300 transition-colors"
            >
              Post-Quantum Standards
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
