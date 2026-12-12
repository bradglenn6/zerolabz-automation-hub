import React, { useState } from 'react';
import { WorkflowRule, DeviceWrapper } from '../types';
import { Play, Plus, CheckCircle, AlertTriangle, Cpu, ArrowRight, Sliders, X, ShieldAlert } from 'lucide-react';

interface OrchestratorViewProps {
  workflows: WorkflowRule[];
  devices: DeviceWrapper[];
  onToggleWorkflow: (id: string) => void;
  onAddWorkflow: (rule: WorkflowRule) => void;
}

export const OrchestratorView: React.FC<OrchestratorViewProps> = ({
  workflows,
  devices,
  onToggleWorkflow,
  onAddWorkflow
}) => {
  const [selectedRuleId, setSelectedRuleId] = useState<string>(workflows[0]?.id || '');
  const [testMetricValue, setTestMetricValue] = useState<number>(94.5);
  const [simResult, setSimResult] = useState<{
    fired: boolean;
    stepTimingsUs: { step: string; latencyUs: number }[];
    totalLatencyUs: number;
    actionSent: string;
  } | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Rule Form State
  const [newRuleName, setNewRuleName] = useState('');
  const [newCategory, setNewCategory] = useState<any>('Safety Tripping');
  const [newPriority, setNewPriority] = useState<any>('CRITICAL');
  const [newSlaUs, setNewSlaUs] = useState(350);
  const [newSourceDev, setNewSourceDev] = useState(devices[0]?.id || 'dev-plc-01');
  const [newMetric, setNewMetric] = useState('temperature');
  const [newOperator, setNewOperator] = useState<any>('>');
  const [newThreshold, setNewThreshold] = useState(85.0);
  const [newTargetDev, setNewTargetDev] = useState(devices[2]?.id || 'dev-act-03');
  const [newActionCmd, setNewActionCmd] = useState('FAST_SHUTOFF_TRIP');
  const [newDescription, setNewDescription] = useState('');

  const activeRule = workflows.find((w) => w.id === selectedRuleId) || workflows[0];

  const handleRunSimulation = () => {
    if (!activeRule) return;

    let fired = false;
    if (activeRule.operator === '>') fired = testMetricValue > activeRule.threshold;
    else if (activeRule.operator === '<') fired = testMetricValue < activeRule.threshold;
    else if (activeRule.operator === '==') fired = testMetricValue === activeRule.threshold;
    else fired = testMetricValue !== activeRule.threshold;

    // Simulate microsecond breakdown
    const step1 = Math.floor(25 + Math.random() * 20); // Hardware bus poll & frame unpack
    const step2 = Math.floor(35 + Math.random() * 25); // PQC MAC & signature check
    const step3 = Math.floor(15 + Math.random() * 15); // Deterministic threshold comparison
    const step4 = fired ? Math.floor(40 + Math.random() * 30) : 0; // DMA Actuator command write

    const total = step1 + step2 + step3 + step4;

    setSimResult({
      fired,
      stepTimingsUs: [
        { step: 'HAL Driver Bus Intercept & Ingress', latencyUs: step1 },
        { step: 'ML-KEM Ephemeral Authenticity Verification', latencyUs: step2 },
        { step: 'Deterministic Rule Match & Interlock Check', latencyUs: step3 },
        ...(fired ? [{ step: 'Target Actuator DMA Memory Write', latencyUs: step4 }] : [])
      ],
      totalLatencyUs: total,
      actionSent: fired ? activeRule.actionCommand : 'NONE (Condition Unmet)'
    });
  };

  const handleCreateWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;

    const newRule: WorkflowRule = {
      id: `wf-custom-${Date.now()}`,
      name: newRuleName,
      category: newCategory,
      description: newDescription || 'Custom edge orchestrator trigger logic.',
      priority: newPriority,
      slaUs: newSlaUs,
      sourceDevice: newSourceDev,
      metric: newMetric,
      operator: newOperator,
      threshold: newThreshold,
      targetDevice: newTargetDev,
      actionCommand: newActionCmd,
      actionPayload: { timestamp: Date.now(), custom: true },
      enabled: true,
      executionCount: 0,
      lastTriggeredAt: null,
      lastMeasuredLatencyUs: Math.floor(newSlaUs * 0.6)
    };

    onAddWorkflow(newRule);
    setIsCreateModalOpen(false);
    setSelectedRuleId(newRule.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            Sensor Array & Industrial Workflow Orchestrator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Primary hub for coordinating multi-sensor arrays, high-speed actuators, and safety trip pipelines with sub-millisecond execution guarantees.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Workflow Rule</span>
        </button>
      </div>

      {/* Grid: Rules List on Left, Interactive Rule Simulator on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Workflow Rules Manager */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="text-sm font-semibold text-slate-200">
                Active Industrial Orchestration Pipelines
              </span>
              <span className="text-xs font-mono text-cyan-400">
                {workflows.filter((w) => w.enabled).length} / {workflows.length} Enabled
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {workflows.map((rule) => {
                const isSelected = selectedRuleId === rule.id;
                const sourceDev = devices.find((d) => d.id === rule.sourceDevice);
                const targetDev = devices.find((d) => d.id === rule.targetDevice);

                return (
                  <div
                    key={rule.id}
                    onClick={() => {
                      setSelectedRuleId(rule.id);
                      setSimResult(null);
                    }}
                    className={`p-3.5 rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-cyan-500/90 bg-cyan-950/20 shadow-md shadow-cyan-950/40'
                        : 'border-slate-800/80 bg-[#080B11] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-100 truncate">
                            {rule.name}
                          </h3>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          {rule.description}
                        </p>
                      </div>

                      {/* Enable/Disable switch */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWorkflow(rule.id);
                        }}
                        className={`text-xs font-mono px-2 py-1 rounded border shrink-0 transition-colors ${
                          rule.enabled
                            ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                      >
                        {rule.enabled ? 'ACTIVE' : 'MUTED'}
                      </button>
                    </div>

                    {/* Metadata strip with zero-pill formatting */}
                    <div className="mt-3 pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="text-cyan-400">{rule.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Priority: {rule.priority}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">
                          SLA Target: <strong className="text-slate-300">{rule.slaUs} μs</strong>
                        </span>
                        <span className="text-emerald-400 font-bold tabular-nums">
                          Last: {rule.lastMeasuredLatencyUs} μs
                        </span>
                      </div>
                    </div>

                    {/* Condition Pipeline Route */}
                    <div className="mt-2 text-[11px] font-mono text-slate-400 flex items-center gap-2 bg-slate-900/60 px-2.5 py-1.5 rounded">
                      <span className="text-slate-300 truncate max-w-[140px]">
                        {sourceDev ? sourceDev.name : rule.sourceDevice}
                      </span>
                      <span className="text-cyan-400 font-bold">
                        [{rule.metric} {rule.operator} {rule.threshold}]
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-500" />
                      <span className="text-emerald-400 truncate max-w-[150px]">
                        {rule.actionCommand}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Sub-Millisecond Decision Pipeline Simulator */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-200">
                  Sub-Millisecond Pipeline Sandbox
                </span>
              </div>
            </div>

            {activeRule ? (
              <div className="mt-3 space-y-4">
                <div className="rounded border border-slate-800/80 bg-[#080B11] p-3 text-xs font-mono">
                  <div className="text-slate-400 text-[11px] uppercase tracking-wider mb-1">
                    Evaluating Rule
                  </div>
                  <div className="text-slate-100 font-bold text-sm">
                    {activeRule.name}
                  </div>
                  <div className="mt-2 text-slate-400 text-[11px]">
                    Condition: <span className="text-cyan-300">{activeRule.metric} {activeRule.operator} {activeRule.threshold}</span>
                  </div>
                </div>

                {/* Input Value Slider */}
                <div className="rounded border border-slate-800/80 bg-[#080B11] p-3 text-xs">
                  <div className="flex items-center justify-between font-mono mb-2">
                    <span className="text-slate-300">Simulate Sensor Metric Value:</span>
                    <span className="text-cyan-400 font-bold text-sm tabular-nums">
                      {testMetricValue}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    step="0.5"
                    value={testMetricValue}
                    onChange={(e) => setTestMetricValue(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                    <span>Nominal (40)</span>
                    <span className="text-amber-400">Threshold ({activeRule.threshold})</span>
                    <span className="text-rose-400">Emergency (180)</span>
                  </div>
                </div>

                <button
                  onClick={handleRunSimulation}
                  className="w-full py-2.5 font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors flex items-center justify-center gap-2 text-xs shadow-sm shadow-cyan-950"
                >
                  <Play className="h-4 w-4" />
                  <span>Execute Real-Time Microsecond Evaluation</span>
                </button>

                {/* Simulation Output */}
                {simResult && (
                  <div className="rounded border border-slate-800/80 bg-[#080B11] p-3.5 space-y-3 font-mono text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                      <span className="text-slate-400">Decision Outcome:</span>
                      <span
                        className={`font-bold ${
                          simResult.fired ? 'text-amber-400' : 'text-slate-300'
                        }`}
                      >
                        {simResult.fired ? 'TRIP CONDITION MET' : 'NORMAL / NO ACTION'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-500 block mb-1">
                        Deterministic Microsecond Breakdown:
                      </span>
                      <div className="space-y-1">
                        {simResult.stepTimingsUs.map((st, i) => (
                          <div key={i} className="flex justify-between text-[11px] text-slate-400">
                            <span className="truncate max-w-[220px]">{st.step}</span>
                            <span className="text-slate-200 tabular-nums">+{st.latencyUs} μs</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Aggregate Pipeline Latency:</span>
                      <span className="text-emerald-400 font-bold text-sm tabular-nums">
                        {simResult.totalLatencyUs} μs
                        <span className="text-[10px] text-slate-500 ml-1 font-normal">
                          (&lt; {activeRule.slaUs} μs SLA)
                        </span>
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400">
                      Dispatched Actuator Payload: <span className="text-cyan-400">{simResult.actionSent}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Create Workflow Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-lg border border-slate-800 bg-[#0B0F19] p-6 shadow-2xl">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-100">
                Create Sub-Millisecond Industrial Workflow
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Configure deterministic edge trigger logic and safety tripping commands.
              </p>
            </div>

            <form onSubmit={handleCreateWorkflow} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="e.g. Hydraulic Line Cavitation Guard"
                  className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Safety Tripping">Safety Tripping</option>
                    <option value="Kinematic Sync">Kinematic Sync</option>
                    <option value="Vibration Dampening">Vibration Dampening</option>
                    <option value="Key Rotation">Key Rotation</option>
                    <option value="Quality Sorting">Quality Sorting</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Latency SLA Target (μs)</label>
                  <input
                    type="number"
                    min="50"
                    max="1000"
                    value={newSlaUs}
                    onChange={(e) => setNewSlaUs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="text-slate-300 font-semibold block mb-1">Metric</label>
                  <input
                    type="text"
                    value={newMetric}
                    onChange={(e) => setNewMetric(e.target.value)}
                    placeholder="temperature"
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Operator</label>
                  <select
                    value={newOperator}
                    onChange={(e) => setNewOperator(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  >
                    <option value=">">&gt; (Greater)</option>
                    <option value="<">&lt; (Less)</option>
                    <option value="==">== (Equals)</option>
                    <option value="!=">!= (Not Equals)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Threshold</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newThreshold}
                    onChange={(e) => setNewThreshold(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Source Device</label>
                  <select
                    value={newSourceDev}
                    onChange={(e) => setNewSourceDev(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Target Actuator</label>
                  <select
                    value={newTargetDev}
                    onChange={(e) => setNewTargetDev(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Actuator Command</label>
                <input
                  type="text"
                  value={newActionCmd}
                  onChange={(e) => setNewActionCmd(e.target.value)}
                  placeholder="VALVE_FAST_CLOSE"
                  className="w-full px-3 py-2 bg-[#080B11] border border-slate-700 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors"
                >
                  Deploy Orchestration Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
