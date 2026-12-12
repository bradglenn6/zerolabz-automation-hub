export type ProtocolType = 'Modbus TCP' | 'Modbus RTU' | 'OPC UA' | 'CANopen' | 'EtherCAT' | 'BACnet' | 'SPI/I2C' | 'PROFINET';

export type DeviceType = 'Industrial PLC' | 'Multi-Sensor Array' | 'Precision Actuator' | 'Power Analyzer' | 'Turbine Monitor' | 'Robotic Cell' | 'Chemical Reactor';

export type DeviceStatus = 'online' | 'standby' | 'degraded' | 'calibrating';

export type PQCCipherSuite = 'ML-KEM-1024 + AES-256-GCM' | 'Hybrid X25519+ML-KEM-1024' | 'Falcon-1024 + ChaCha20' | 'ML-DSA-87 Attestation';

export interface RegisterMapItem {
  id: string;
  registerAddress: number;
  registerType: 'Holding Register' | 'Input Register' | 'Coil' | 'Discrete Input';
  name: string;
  dataType: 'float32' | 'uint16' | 'int32' | 'boolean';
  scale: number;
  unit: string;
  currentValue: number;
}

export interface DeviceWrapper {
  id: string;
  name: string;
  model: string;
  manufacturer: string;
  deviceType: DeviceType;
  protocol: ProtocolType;
  endpoint: string; // e.g. 192.168.10.45:502 or /dev/ttyUSB0:115200
  status: DeviceStatus;
  samplingRateHz: number;
  edgeCluster: string;
  pqcCipherSuite: PQCCipherSuite;
  pqcKeyFingerprint: string;
  registers: RegisterMapItem[];
  meanDecisionLatencyUs: number;
  packetRateMsgsSec: number;
  bufferOverrunPolicy: 'Drop Oldest' | 'Drop Newest' | 'Backpressure Hold';
  firmwareVersion: string;
  lastHeartbeatMs: number;
  uptimePct?: number;
  telemetry: {
    temperature: number;
    vibrationRms: number;
    pressureKpa: number;
    actuatorDutyPct: number;
    voltageV: number;
  };
}

export interface TelemetryPacket {
  id: string;
  timestamp: number;
  topic: string;
  deviceId: string;
  deviceName: string;
  protocol: ProtocolType;
  qos: 0 | 1 | 2;
  pqEncrypted: boolean;
  latencyUs: number;
  payload: Record<string, any>;
}

export interface WorkflowRule {
  id: string;
  name: string;
  category: 'Safety Tripping' | 'Kinematic Sync' | 'Vibration Dampening' | 'Key Rotation' | 'Quality Sorting';
  description: string;
  priority: 'CRITICAL' | 'HIGH' | 'NORMAL';
  slaUs: number; // e.g. 350 microseconds
  sourceDevice: string;
  metric: string;
  operator: '>' | '<' | '==' | '!=' | 'range';
  threshold: number;
  targetDevice: string;
  actionCommand: string;
  actionPayload: Record<string, any>;
  enabled: boolean;
  executionCount: number;
  lastTriggeredAt: number | null;
  lastMeasuredLatencyUs: number;
}

export interface BenchmarkMetrics {
  id: string;
  title: string;
  description: string;
  category: 'Deterministic Edge Logic' | 'PQC Lattice Math' | 'Lock-Free Ring Dispatch' | 'CBOR Serialization';
  iterations: number;
  durationMs: number;
  opsPerSec: number;
  p50Us: number;
  p90Us: number;
  p99Us: number;
  p999Us: number;
  jitterVarianceUs: number;
  targetBudgetUs: number;
  slaPassed: boolean;
  samples: number[];
}

export interface CloudNodeCluster {
  id: string;
  name: string;
  provider: 'AWS Greengrass' | 'Azure IoT Edge' | 'GCP Edge TPU' | 'ZeroLabz Baremetal';
  region: string;
  nodeCount: number;
  status: 'Nominal' | 'Syncing' | 'Degraded';
  ingressMsgSec: number;
  pqcTunnelActive: boolean;
  meanLatencyUs: number;
}

export interface PQCSessionState {
  kemAlgorithm: string;
  kemPublicKeyHex: string;
  kemCiphertextHex: string;
  derivedSharedKeyHex: string;
  digitalSignatureHex: string;
  entropyBits: number;
  encapsulationLatencyUs: number;
  decapsulationLatencyUs: number;
  complianceStandard: string;
}
