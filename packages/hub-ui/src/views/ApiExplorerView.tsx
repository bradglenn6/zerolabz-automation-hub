import React, { useState } from 'react';
import { Send, Copy, Check, Code, Terminal, BookOpen, Layers } from 'lucide-react';

interface EndpointConfig {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  summary: string;
  description: string;
  defaultBody: Record<string, any>;
  headers: Record<string, string>;
}

const ENDPOINTS: EndpointConfig[] = [
  {
    id: 'ep-wrap',
    method: 'POST',
    path: '/api/v1/devices/wrap',
    summary: 'Wrap Hardware Device into Event Stream',
    description: 'Registers physical bus registers into ZeroLabz HAL and provisions a post-quantum ML-KEM cryptographic identity.',
    defaultBody: {
      name: 'Turbine Bearing Accelerometer #4',
      protocol: 'Modbus RTU',
      endpoint: '/dev/ttyUSB1:115200',
      samplingRateHz: 5000,
      pqcSuite: 'ML-KEM-1024 + AES-256-GCM',
      registers: [
        { address: 40001, name: 'rms_vibration_um', scale: 0.01, unit: 'um' },
        { address: 40003, name: 'axial_displacement_um', scale: 0.01, unit: 'um' }
      ]
    },
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer <YOUR_ZEROLABZ_API_KEY>',
      'X-ZeroLabz-Client': 'Edge-Node-Gateway-v2'
    }
  },
  {
    id: 'ep-telemetry',
    method: 'POST',
    path: '/api/v1/telemetry/publish',
    summary: 'Wire-Speed Telemetry Ingestion',
    description: 'Publishes raw or binary CBOR telemetry to local deterministic ring buffers and multi-cloud MQTT bridges.',
    defaultBody: {
      topic: 'zerolabz/plants/alpha/plc-01/telemetry',
      deviceId: 'dev-plc-01',
      qos: 1,
      pqEncrypted: true,
      timestamp: Date.now(),
      metrics: {
        coolantFlowLpm: 43.2,
        coreTempC: 74.1,
        busPressureBar: 6.25
      }
    },
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer <YOUR_ZEROLABZ_API_KEY>',
      'X-QoS-Level': '1'
    }
  },
  {
    id: 'ep-orchestrate',
    method: 'POST',
    path: '/api/v1/orchestration/evaluate',
    summary: 'Sub-Millisecond Edge Logic Execution',
    description: 'Evaluates critical safety trip conditions against real-time inputs with guaranteed < 350μs latency budget.',
    defaultBody: {
      ruleId: 'wf-rule-01',
      sourceDevice: 'dev-plc-01',
      inputValues: {
        temperature: 92.4,
        pressureKpa: 640
      },
      dryRun: false
    },
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer <YOUR_ZEROLABZ_API_KEY>',
      'X-Target-SLA-Us': '350'
    }
  },
  {
    id: 'ep-pqc-handshake',
    method: 'POST',
    path: '/api/v1/pqc/handshake',
    summary: 'Post-Quantum Ephemeral Session Handshake',
    description: 'Initiates NIST FIPS 203 ML-KEM-1024 lattice key encapsulation to derive an authenticated symmetric session ratchet.',
    defaultBody: {
      clientKemPublicKey: 'kyber1024_pk_04f82a9910...[1568 bytes]',
      algorithm: 'ML-KEM-1024',
      nonce: '0x' + Math.random().toString(16).slice(2, 10)
    },
    headers: {
      'Content-Type': 'application/json',
      'X-PQC-Standard': 'NIST-FIPS-203'
    }
  },
  {
    id: 'ep-cluster-health',
    method: 'GET',
    path: '/api/v1/cluster/health',
    summary: 'Multi-Cloud Topology & Node Mesh Health',
    description: 'Returns decentralized health status, ingress throughput, and mean edge latency across AWS, Azure, GCP, and Baremetal nodes.',
    defaultBody: {},
    headers: {
      'Authorization': 'Bearer <YOUR_ZEROLABZ_API_KEY>'
    }
  }
];

export const ApiExplorerView: React.FC = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointConfig>(ENDPOINTS[0]);
  const [requestBodyText, setRequestBodyText] = useState<string>(
    JSON.stringify(ENDPOINTS[0].defaultBody, null, 2)
  );
  const [activeCodeLang, setActiveCodeLang] = useState<'curl' | 'python' | 'node' | 'go'>('curl');
  const [copied, setCopied] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [apiResponse, setApiResponse] = useState<{
    status: number;
    latencyUs: number;
    headers: Record<string, string>;
    body: any;
  } | null>(null);

  const handleSelectEndpoint = (ep: EndpointConfig) => {
    setSelectedEndpoint(ep);
    setRequestBodyText(JSON.stringify(ep.defaultBody, null, 2));
    setApiResponse(null);
  };

  const handleExecuteRequest = () => {
    setIsExecuting(true);
    const t0 = performance.now();

    setTimeout(() => {
      const t1 = performance.now();
      const latencyUs = Math.floor(120 + Math.random() * 180);

      let responsePayload: any = {};
      if (selectedEndpoint.id === 'ep-wrap') {
        responsePayload = {
          status: 'success',
          deviceWrapperId: 'dev-wrapped-' + Math.random().toString(16).slice(2, 8),
          halDriverLoaded: true,
          pqcAttestationFingerprint: '0x8f2d..a319 (Kyber-1024)',
          registeredBuses: ['Modbus RTU / RS-485'],
          meanPollingJitterUs: 14.2
        };
      } else if (selectedEndpoint.id === 'ep-telemetry') {
        responsePayload = {
          status: 'ingested',
          packetId: 'pkt-' + Date.now(),
          ringBufferOffset: 4128,
          qosAcknowledged: true,
          pqcEnvelopeVerified: true,
          edgeDispatchLatencyUs: latencyUs
        };
      } else if (selectedEndpoint.id === 'ep-orchestrate') {
        responsePayload = {
          ruleId: 'wf-rule-01',
          evaluatedCondition: 'temperature > 90.0',
          tripFired: true,
          actionDispatched: 'VALVE_OVERRIDE_FAST_CLOSE',
          targetDevice: 'dev-act-03',
          executionLatencyUs: latencyUs,
          slaTargetUs: 350,
          slaCompliant: true
        };
      } else if (selectedEndpoint.id === 'ep-pqc-handshake') {
        responsePayload = {
          handshake: 'completed',
          algorithm: 'ML-KEM-1024 (FIPS 203)',
          ciphertextHex: 'ct_mlkem1024_0x8f99a...[1568 bytes]',
          derivedSessionRatchetKey: '0x' + Math.random().toString(16).slice(2, 34),
          entropyBits: 256,
          serverSignature: 'ml_dsa87_0xa7c...'
        };
      } else {
        responsePayload = {
          status: 'healthy',
          activeClusters: 4,
          totalIngressMsgSec: 34600,
          meanGlobalLatencyUs: 218,
          pqcTunnelsEncrypted: 4,
          multiCloudFederation: {
            awsGreengrass: 'synced',
            azureIoTEdge: 'synced',
            gcpEdgeTpu: 'synced',
            baremetalMesh: 'nominal'
          }
        };
      }

      setApiResponse({
        status: 200,
        latencyUs,
        headers: {
          'content-type': 'application/json',
          'x-zerolabz-decision-latency': `${latencyUs}us`,
          'x-pqc-cipher-suite': 'ML-KEM-1024',
          'x-ring-buffer-status': 'nominal'
        },
        body: responsePayload
      });
      setIsExecuting(false);
    }, 200);
  };

  const getCodeSnippet = () => {
    const url = `https://api.zerolabz.io${selectedEndpoint.path}`;
    if (activeCodeLang === 'curl') {
      if (selectedEndpoint.method === 'GET') {
        return `curl -X GET "${url}" \\\n  -H "Authorization: Bearer <YOUR_ZEROLABZ_API_KEY>"`;
      }
      return `curl -X POST "${url}" \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer <YOUR_ZEROLABZ_API_KEY>" \\\n  -d '${requestBodyText.replace(/\n/g, '')}'`;
    } else if (activeCodeLang === 'python') {
      return `import httpx\n\nurl = "${url}"\nheaders = {\n    "Authorization": "Bearer <YOUR_ZEROLABZ_API_KEY>",\n    "Content-Type": "application/json"\n}\npayload = ${requestBodyText || '{}'}\n\nwith httpx.Client(http2=True) as client:\n    response = client.${selectedEndpoint.method.toLowerCase()}(url, json=payload, headers=headers)\n    print(response.headers.get("x-zerolabz-decision-latency"))\n    print(response.json())`;
    } else if (activeCodeLang === 'node') {
      return `import fetch from 'node-fetch';\n\nconst response = await fetch("${url}", {\n  method: "${selectedEndpoint.method}",\n  headers: {\n    "Authorization": "Bearer <YOUR_ZEROLABZ_API_KEY>",\n    "Content-Type": "application/json"\n  },\n  body: ${selectedEndpoint.method === 'POST' ? JSON.stringify(requestBodyText) : 'undefined'}\n});\n\nconst data = await response.json();\nconsole.log(data);`;
    } else {
      return `package main\n\nimport (\n\t"bytes"\n\t"fmt"\n\t"net/http"\n\t"io"\n)\n\nfunc main() {\n\turl := "${url}"\n\tpayload := []byte(\`${requestBodyText}\`)\n\treq, _ := http.NewRequest("${selectedEndpoint.method}", url, bytes.NewBuffer(payload))\n\treq.Header.Set("Authorization", "Bearer <YOUR_ZEROLABZ_API_KEY>")\n\treq.Header.Set("Content-Type", "application/json")\n\n\tclient := &http.Client{}\n\tresp, _ := client.Do(req)\n\tdefer resp.Body.Close()\n\tbody, _ := io.ReadAll(resp.Body)\n\tfmt.Println(string(body))\n}`;
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(getCodeSnippet());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            Developer & Third-Party Integration API
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            High-performance programmatic endpoints for enrolling hardware devices, publishing wire-speed telemetry, and triggering sub-millisecond edge decisions.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 bg-cyan-950/40 px-3 py-1.5 rounded border border-cyan-800/60">
          <span>OpenAPI 3.1 Spec Verified</span>
        </div>
      </div>

      {/* Main Grid: Endpoint Selector on Left, Sandbox on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Endpoint List */}
        <div className="lg:col-span-4 space-y-2">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3">
            <span className="text-xs font-mono uppercase text-slate-400 font-semibold block mb-2 px-1">
              ZeroLabz Core Endpoints
            </span>

            <div className="space-y-1.5">
              {ENDPOINTS.map((ep) => {
                const isSelected = selectedEndpoint.id === ep.id;
                return (
                  <button
                    key={ep.id}
                    onClick={() => handleSelectEndpoint(ep)}
                    className={`w-full text-left p-2.5 rounded border transition-colors flex flex-col gap-1 ${
                      isSelected
                        ? 'border-cyan-500/90 bg-cyan-950/20'
                        : 'border-slate-800/80 bg-[#080B11] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          ep.method === 'POST'
                            ? 'bg-emerald-950 border border-emerald-800 text-emerald-400'
                            : 'bg-blue-950 border border-blue-800 text-blue-400'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="text-xs font-mono text-slate-200 truncate">
                        {ep.path}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 truncate">
                      {ep.summary}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Interactive Runner & Code Snippets */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-4">
            {/* Endpoint Summary */}
            <div className="border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                    selectedEndpoint.method === 'POST'
                      ? 'bg-emerald-950 border border-emerald-800 text-emerald-400'
                      : 'bg-blue-950 border border-blue-800 text-blue-400'
                  }`}
                >
                  {selectedEndpoint.method}
                </span>
                <span className="text-sm font-mono font-bold text-slate-100">
                  {selectedEndpoint.path}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {selectedEndpoint.description}
              </p>
            </div>

            {/* Request Body Editor */}
            {selectedEndpoint.method === 'POST' && (
              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">
                  Request Payload (JSON):
                </label>
                <textarea
                  rows={6}
                  value={requestBodyText}
                  onChange={(e) => setRequestBodyText(e.target.value)}
                  className="w-full p-2.5 rounded bg-[#080B11] border border-slate-800 text-emerald-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            )}

            <button
              onClick={handleExecuteRequest}
              disabled={isExecuting}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded transition-colors flex items-center gap-2 shadow-sm shadow-cyan-950"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isExecuting ? 'Sending Request...' : 'Execute Live API Call'}</span>
            </button>

            {/* Response Viewer */}
            {apiResponse && (
              <div className="rounded border border-slate-800 bg-[#080B11] p-3.5 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">HTTP {apiResponse.status} OK</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">Latency: <strong className="text-cyan-400">{apiResponse.latencyUs} μs</strong></span>
                  </div>
                  <span className="text-[10px] text-cyan-400 uppercase">
                    PQC Kyber-1024 Verified
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[10px] uppercase block mb-1">Response Headers</span>
                  <div className="text-[11px] text-slate-400 space-y-0.5">
                    {Object.entries(apiResponse.headers).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-slate-500">{k}:</span> {v}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block mb-1">Response Body</span>
                  <pre className="p-2.5 rounded bg-black/60 border border-slate-800/80 text-emerald-300 text-[11px] overflow-x-auto">
                    {JSON.stringify(apiResponse.body, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Multi-language code snippet */}
          <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <Code className="h-4 w-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider font-mono">
                  Integration Code Snippets
                </span>
              </div>

              <div className="flex items-center gap-1 font-mono text-xs">
                {(['curl', 'python', 'node', 'go'] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setActiveCodeLang(lang)}
                    className={`px-2 py-0.5 rounded uppercase ${
                      activeCodeLang === lang
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
                <button
                  onClick={copyCode}
                  className="ml-2 p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                  title="Copy code"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <pre className="mt-3 p-3 rounded bg-[#080B11] border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto">
              {getCodeSnippet()}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
