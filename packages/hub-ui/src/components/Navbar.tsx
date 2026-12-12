import React from 'react';
import { Play, Pause, Zap, Activity } from 'lucide-react';

export type TabType = 'overview' | 'wrappers' | 'mqtt' | 'orchestrator' | 'benchmarks' | 'pqc' | 'api';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isStreaming: boolean;
  onToggleStreaming: () => void;
  onOpenQuickBench: () => void;
  packetCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isStreaming,
  onToggleStreaming,
  onOpenQuickBench,
  packetCount
}) => {
  const navItems: { id: TabType; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'wrappers', label: 'Hardware Wrappers' },
    { id: 'mqtt', label: 'MQTT Bus' },
    { id: 'orchestrator', label: 'Orchestrator' },
    { id: 'benchmarks', label: 'Benchmarks' },
    { id: 'pqc', label: 'PQC Security' },
    { id: 'api', label: 'Integration API' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-[#080B11]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 group-hover:border-cyan-500 transition-colors">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-100 group-hover:text-cyan-400 transition-colors whitespace-nowrap">
              ZeroLabz Automation Hub
            </span>
          </button>
        </div>

        {/* Zone 2: 4-7 clean text navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap text-xs uppercase tracking-wider ${
                  isActive
                    ? 'text-cyan-400 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-400 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1-2 primary actions */}
        <div className="flex items-center gap-3">
          {/* Telemetry stream status button */}
          <button
            onClick={onToggleStreaming}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded border transition-colors whitespace-nowrap ${
              isStreaming
                ? 'border-emerald-800/80 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/40'
                : 'border-amber-800/80 bg-amber-950/40 text-amber-300 hover:bg-amber-900/40'
            }`}
            title="Toggle live telemetry ingest"
          >
            {isStreaming ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Pause className="h-3 w-3 ml-0.5" />
                <span className="tabular-nums">{packetCount.toLocaleString()} pkts</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-amber-400" />
                <span>Stream Paused</span>
              </>
            )}
          </button>

          {/* Quick benchmark CTA */}
          <button
            onClick={onOpenQuickBench}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors whitespace-nowrap shadow-sm shadow-cyan-950"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Run Benchmark</span>
          </button>
        </div>
      </div>

      {/* Mobile nav bar row for responsiveness */}
      <div className="flex lg:hidden overflow-x-auto border-t border-slate-800/80 px-4 py-2 gap-4 text-xs font-medium scrollbar-none bg-[#090D15]">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`whitespace-nowrap uppercase tracking-wider py-1 ${
              activeTab === item.id ? 'text-cyan-400 font-semibold' : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
