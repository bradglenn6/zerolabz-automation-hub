import React, { useState } from 'react';
import { TelemetryPacket } from '../types';
import { Send, Filter, Lock, Radio, Database, CheckCircle, Terminal, Play, Pause } from 'lucide-react';

interface MqttStreamViewProps {
  packets: TelemetryPacket[];
  isStreaming: boolean;
  onToggleStreaming: () => void;
  onPublishPacket: (packet: Partial<TelemetryPacket>) => void;
}

export const MqttStreamView: React.FC<MqttStreamViewProps> = ({
  packets,
  isStreaming,
  onToggleStreaming,
  onPublishPacket
}) => {
  const [topicFilter, setTopicFilter] = useState<string>('');
  const [qosFilter, setQosFilter] = useState<string>('all');
  const [selectedPacket, setSelectedPacket] = useState<TelemetryPacket | null>(null);

  // Publisher State
  const [pubTopic, setPubTopic] = useState('zerolabz/plant-alpha/actuator-03/cmd');
  const [pubQos, setPubQos] = useState<0 | 1 | 2>(1);
  const [pubPayload, setPubPayload] = useState(
    JSON.stringify({ command: 'ACTUATE_SPOOL_STEP', targetPositionMm: 45.0, overrideInterlock: false }, null, 2)
  );
  const [pubPqcEncrypted, setPubPqcEncrypted] = useState(true);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);

  const filteredPackets = packets.filter((p) => {
    const matchesTopic = !topicFilter || p.topic.toLowerCase().includes(topicFilter.toLowerCase());
    const matchesQos = qosFilter === 'all' || p.qos.toString() === qosFilter;
    return matchesTopic && matchesQos;
  });

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(pubPayload);
      onPublishPacket({
        topic: pubTopic,
        qos: pubQos,
        pqEncrypted: pubPqcEncrypted,
        payload: parsed,
        deviceName: 'Manual Operator Terminal',
        protocol: 'Modbus TCP'
      });
      setPublishStatus('Message acknowledged & ingested by ZeroLabz edge broker');
      setTimeout(() => setPublishStatus(null), 3000);
    } catch (err: any) {
      setPublishStatus(`Invalid JSON: ${err.message}`);
    }
  };

  const applyPreset = (presetName: string) => {
    if (presetName === 'override') {
      setPubTopic('zerolabz/plant-alpha/actuator-03/cmd');
      setPubPayload(JSON.stringify({ command: 'EMERGENCY_VENT_VALVE', reliefRatePct: 100, triggerMs: Date.now() }, null, 2));
    } else if (presetName === 'sample') {
      setPubTopic('zerolabz/plant-beta/turbine-05/config');
      setPubPayload(JSON.stringify({ command: 'SET_SAMPLE_RATE_HZ', rateHz: 5000, enableDma: true }, null, 2));
    } else if (presetName === 'rekey') {
      setPubTopic('zerolabz/security/pqc-handshake/renew');
      setPubPayload(JSON.stringify({ action: 'ROTATE_KYBER_SESSION', nonce: '0x' + Math.random().toString(16).slice(2, 10) }, null, 2));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            MQTT Integration & Scalable Event Stream Broker
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time wire-speed topic inspector with post-quantum encrypted payload envelopes and QoS enforcement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onToggleStreaming}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded border transition-colors whitespace-nowrap ${
              isStreaming
                ? 'border-emerald-800 bg-emerald-950/40 text-emerald-300'
                : 'border-amber-800 bg-amber-950/40 text-amber-300'
            }`}
          >
            {isStreaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isStreaming ? 'Pause Ingest Stream' : 'Resume Ingest Stream'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Stream & Topic Inspector + Live Publisher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Stream Inspector */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-200">
                  Live Wire Packets
                </span>
                <span className="text-xs font-mono text-slate-500">
                  ({filteredPackets.length} in buffer)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Filter topic (#, +)..."
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                  className="px-2.5 py-1 text-xs bg-[#080B11] border border-slate-800 rounded text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                />

                <select
                  value={qosFilter}
                  onChange={(e) => setQosFilter(e.target.value)}
                  className="px-2 py-1 text-xs bg-[#080B11] border border-slate-800 rounded text-slate-300 focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="all">All QoS</option>
                  <option value="0">QoS 0</option>
                  <option value="1">QoS 1</option>
                  <option value="2">QoS 2</option>
                </select>
              </div>
            </div>

            {/* Packets Stream Table */}
            <div className="mt-3 space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
              {filteredPackets.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No MQTT messages match current filter criteria.
                </div>
              ) : (
                filteredPackets.map((pkt) => {
                  const isSelected = selectedPacket?.id === pkt.id;
                  return (
                    <div
                      key={pkt.id}
                      onClick={() => setSelectedPacket(pkt)}
                      className={`p-2.5 rounded border text-xs font-mono cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-cyan-500/80 bg-cyan-950/20'
                          : 'border-slate-800/70 bg-[#080B11] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-cyan-400 font-semibold truncate">
                          {pkt.topic}
                        </span>
                        <div className="flex items-center gap-2 shrink-0 text-[11px]">
                          <span className="text-indigo-400">QoS {pkt.qos}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-emerald-400 font-bold tabular-nums">
                            {pkt.latencyUs} μs
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-slate-400 text-[11px]">
                        <span className="truncate max-w-[280px]">
                          {pkt.deviceName} ({pkt.protocol})
                        </span>
                        <span className="text-slate-600">
                          {new Date(pkt.timestamp).toLocaleTimeString()}.{String(pkt.timestamp % 1000).padStart(3, '0')}
                        </span>
                      </div>

                      <div className="mt-1 text-slate-500 truncate text-[10px] bg-slate-900/60 px-1.5 py-0.5 rounded">
                        {JSON.stringify(pkt.payload)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Message Details & Live Command Publisher */}
        <div className="lg:col-span-5 space-y-4">
          {/* Packet Details Card */}
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="text-sm font-semibold text-slate-200">
                Payload Inspector & PQC Envelope
              </span>
              {selectedPacket && (
                <span className="text-xs font-mono text-cyan-400">
                  {selectedPacket.id}
                </span>
              )}
            </div>

            {selectedPacket ? (
              <div className="mt-3 space-y-3 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#080B11] p-2.5 rounded border border-slate-800/70">
                  <div>
                    <span className="text-slate-500 block">Topic</span>
                    <span className="text-slate-200 truncate block">{selectedPacket.topic}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Origin Device</span>
                    <span className="text-slate-200 truncate block">{selectedPacket.deviceName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Encryption Standard</span>
                    <span className="text-cyan-400">ML-KEM-1024 Envelope</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Edge Decision Delay</span>
                    <span className="text-emerald-400 font-bold">{selectedPacket.latencyUs} μs</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 text-[11px] block mb-1">Decrypted JSON Payload:</span>
                  <pre className="p-2.5 rounded bg-[#080B11] border border-slate-800/80 text-emerald-300 overflow-x-auto text-[11px]">
                    {JSON.stringify(selectedPacket.payload, null, 2)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                Click any telemetry frame from the live wire feed to inspect cryptographic envelope and payload.
              </div>
            )}
          </div>

          {/* Interactive Publisher */}
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-200">
                  Interactive Edge Actuator Publisher
                </span>
              </div>
            </div>

            <form onSubmit={handlePublish} className="mt-3 space-y-3 text-xs font-mono">
              {/* Presets */}
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">Presets:</span>
                <button
                  type="button"
                  onClick={() => applyPreset('override')}
                  className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                >
                  Valve Override
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('sample')}
                  className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                >
                  5kHz DMA
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('rekey')}
                  className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white"
                >
                  PQC Re-Key
                </button>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 text-[11px]">Destination Topic:</label>
                <input
                  type="text"
                  value={pubTopic}
                  onChange={(e) => setPubTopic(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#080B11] border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1 text-[11px]">QoS Level:</label>
                  <select
                    value={pubQos}
                    onChange={(e) => setPubQos(Number(e.target.value) as any)}
                    className="w-full px-2 py-1.5 bg-[#080B11] border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value={0}>QoS 0 (Fire-and-Forget)</option>
                    <option value={1}>QoS 1 (At Least Once)</option>
                    <option value={2}>QoS 2 (Exactly Once / PQC Ack)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-4">
                  <input
                    type="checkbox"
                    id="pqcEnc"
                    checked={pubPqcEncrypted}
                    onChange={(e) => setPubPqcEncrypted(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <label htmlFor="pqcEnc" className="text-slate-300 text-[11px] cursor-pointer">
                    ML-KEM Encrypt
                  </label>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 text-[11px]">Payload (JSON):</label>
                <textarea
                  rows={4}
                  value={pubPayload}
                  onChange={(e) => setPubPayload(e.target.value)}
                  className="w-full p-2 bg-[#080B11] border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-cyan-500 font-mono text-[11px]"
                />
              </div>

              {publishStatus && (
                <div className="p-2 rounded bg-cyan-950/40 border border-cyan-800/80 text-cyan-300 text-[11px]">
                  {publishStatus}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2 font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors flex items-center justify-center gap-2"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish Wire Event</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
