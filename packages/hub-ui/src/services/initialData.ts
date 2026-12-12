import { DeviceWrapper, WorkflowRule, CloudNodeCluster } from '../types';

export const INITIAL_DEVICES: DeviceWrapper[] = [
  {
    id: 'dev-plc-01',
    name: 'Siemens S7-1500 Modular Line Controller',
    model: 'SIMATIC S7-1518F-4 PN/DP',
    manufacturer: 'Siemens Industrial Automation',
    deviceType: 'Industrial PLC',
    protocol: 'PROFINET',
    endpoint: '10.240.12.10:102',
    status: 'online',
    samplingRateHz: 1000,
    edgeCluster: 'ZeroLabz Baremetal (Plant Alpha)',
    pqcCipherSuite: 'ML-KEM-1024 + AES-256-GCM',
    pqcKeyFingerprint: '0x8f2d..a319 (Kyber-1024 / FIPS-203)',
    registers: [
      { id: 'reg-1', registerAddress: 40001, registerType: 'Holding Register', name: 'Coolant Flow Rate', dataType: 'float32', scale: 0.1, unit: 'L/min', currentValue: 42.8 },
      { id: 'reg-2', registerAddress: 40003, registerType: 'Holding Register', name: 'Primary Core Temp', dataType: 'float32', scale: 0.1, unit: '°C', currentValue: 73.4 },
      { id: 'reg-3', registerAddress: 40005, registerType: 'Holding Register', name: 'Line Bus Pressure', dataType: 'float32', scale: 0.01, unit: 'bar', currentValue: 6.22 },
      { id: 'reg-4', registerAddress: 10001, registerType: 'Coil', name: 'Emergency Trip Solenoid', dataType: 'boolean', scale: 1, unit: 'state', currentValue: 0 }
    ],
    meanDecisionLatencyUs: 218,
    packetRateMsgsSec: 1200,
    bufferOverrunPolicy: 'Backpressure Hold',
    firmwareVersion: 'v3.1.2-pqc',
    lastHeartbeatMs: Date.now() - 40,
    uptimePct: 99.98,
    telemetry: {
      temperature: 73.4,
      vibrationRms: 1.18,
      pressureKpa: 622,
      actuatorDutyPct: 84.2,
      voltageV: 24.08
    }
  },
  {
    id: 'dev-sensor-02',
    name: 'Honeywell Multi-Gas Chromatograph & Thermal Pod',
    model: 'EnCal 3000 Quad-Array',
    manufacturer: 'Honeywell Process Solutions',
    deviceType: 'Multi-Sensor Array',
    protocol: 'Modbus TCP',
    endpoint: '10.240.12.18:502',
    status: 'online',
    samplingRateHz: 500,
    edgeCluster: 'ZeroLabz Baremetal (Plant Alpha)',
    pqcCipherSuite: 'Hybrid X25519+ML-KEM-1024',
    pqcKeyFingerprint: '0x3c7e..bb91 (Dual Post-Quantum)',
    registers: [
      { id: 'reg-5', registerAddress: 30010, registerType: 'Input Register', name: 'Methane CH4 Mole %', dataType: 'float32', scale: 0.001, unit: '%mol', currentValue: 91.42 },
      { id: 'reg-6', registerAddress: 30012, registerType: 'Input Register', name: 'Chamber Thermal Gradient', dataType: 'float32', scale: 0.01, unit: '°C', currentValue: 148.5 },
      { id: 'reg-7', registerAddress: 30014, registerType: 'Input Register', name: 'Catalyst Bed Pressure', dataType: 'float32', scale: 0.1, unit: 'kPa', currentValue: 1140.2 }
    ],
    meanDecisionLatencyUs: 184,
    packetRateMsgsSec: 850,
    bufferOverrunPolicy: 'Drop Oldest',
    firmwareVersion: 'v2.8.0-pqc-kem',
    lastHeartbeatMs: Date.now() - 65,
    uptimePct: 99.92,
    telemetry: {
      temperature: 148.5,
      vibrationRms: 0.42,
      pressureKpa: 1140.2,
      actuatorDutyPct: 0,
      voltageV: 48.02
    }
  },
  {
    id: 'dev-act-03',
    name: 'Moog High-Speed Servo Actuator Valve',
    model: 'D661-G15JOAA Digital Axis',
    manufacturer: 'Moog Precision Motion',
    deviceType: 'Precision Actuator',
    protocol: 'CANopen',
    endpoint: 'can0:node_0x14 (1 Mbps)',
    status: 'online',
    samplingRateHz: 2500,
    edgeCluster: 'ZeroLabz Baremetal (Plant Alpha)',
    pqcCipherSuite: 'ML-KEM-1024 + AES-256-GCM',
    pqcKeyFingerprint: '0x99a1..514c (Kyber-1024 / FIPS-203)',
    registers: [
      { id: 'reg-8', registerAddress: 0x6040, registerType: 'Holding Register', name: 'CiA 402 Controlword', dataType: 'uint16', scale: 1, unit: 'flags', currentValue: 0x000F },
      { id: 'reg-9', registerAddress: 0x6064, registerType: 'Input Register', name: 'Actual Spool Position', dataType: 'int32', scale: 0.001, unit: 'mm', currentValue: 42.185 },
      { id: 'reg-10', registerAddress: 0x6077, registerType: 'Input Register', name: 'Hydraulic Differential Pressure', dataType: 'int32', scale: 0.1, unit: 'bar', currentValue: 210.5 }
    ],
    meanDecisionLatencyUs: 142,
    packetRateMsgsSec: 3200,
    bufferOverrunPolicy: 'Backpressure Hold',
    firmwareVersion: 'v4.0.1-subms',
    lastHeartbeatMs: Date.now() - 15,
    uptimePct: 99.99,
    telemetry: {
      temperature: 52.1,
      vibrationRms: 2.34,
      pressureKpa: 21050,
      actuatorDutyPct: 92.4,
      voltageV: 24.12
    }
  },
  {
    id: 'dev-power-04',
    name: 'Schneider Electric PowerLogic Grid Analyzer',
    model: 'ION9000 High-Resolution Substation PMU',
    manufacturer: 'Schneider Electric',
    deviceType: 'Power Analyzer',
    protocol: 'Modbus TCP',
    endpoint: '10.240.14.80:502',
    status: 'online',
    samplingRateHz: 1200,
    edgeCluster: 'AWS Greengrass (us-east-1)',
    pqcCipherSuite: 'ML-DSA-87 Attestation',
    pqcKeyFingerprint: '0xbb44..e092 (Dilithium-5 / FIPS-204)',
    registers: [
      { id: 'reg-11', registerAddress: 3000, registerType: 'Input Register', name: 'Line 1-2 AC Voltage', dataType: 'float32', scale: 1, unit: 'V', currentValue: 480.12 },
      { id: 'reg-12', registerAddress: 3010, registerType: 'Input Register', name: 'Harmonic Distortion THD', dataType: 'float32', scale: 0.01, unit: '%', currentValue: 1.48 },
      { id: 'reg-13', registerAddress: 3020, registerType: 'Input Register', name: 'Real Power Active', dataType: 'float32', scale: 0.1, unit: 'kW', currentValue: 785.4 }
    ],
    meanDecisionLatencyUs: 295,
    packetRateMsgsSec: 1450,
    bufferOverrunPolicy: 'Drop Oldest',
    firmwareVersion: 'v1.9.4-sec',
    lastHeartbeatMs: Date.now() - 110,
    uptimePct: 99.85,
    telemetry: {
      temperature: 38.6,
      vibrationRms: 0.12,
      pressureKpa: 101.3,
      actuatorDutyPct: 0,
      voltageV: 480.12
    }
  },
  {
    id: 'dev-turbine-05',
    name: 'Bently Nevada High-Bandwidth Vibration Rack',
    model: '3500/42M Proximitor Shaft Monitor',
    manufacturer: 'Baker Hughes / Bently Nevada',
    deviceType: 'Turbine Monitor',
    protocol: 'Modbus RTU',
    endpoint: '/dev/ttyUSB0:115200',
    status: 'online',
    samplingRateHz: 5000,
    edgeCluster: 'ZeroLabz Baremetal (Plant Beta)',
    pqcCipherSuite: 'ML-KEM-1024 + AES-256-GCM',
    pqcKeyFingerprint: '0x22f1..19aa (Kyber-1024 / FIPS-203)',
    registers: [
      { id: 'reg-14', registerAddress: 40100, registerType: 'Holding Register', name: 'Direct Peak-Peak Vibration', dataType: 'float32', scale: 0.01, unit: 'μm', currentValue: 18.42 },
      { id: 'reg-15', registerAddress: 40102, registerType: 'Holding Register', name: 'Shaft 1X Radial Amplitude', dataType: 'float32', scale: 0.01, unit: 'μm', currentValue: 9.15 },
      { id: 'reg-16', registerAddress: 40104, registerType: 'Holding Register', name: 'Journal Bearing Thrust Temp', dataType: 'float32', scale: 0.1, unit: '°C', currentValue: 88.2 }
    ],
    meanDecisionLatencyUs: 116,
    packetRateMsgsSec: 4100,
    bufferOverrunPolicy: 'Backpressure Hold',
    firmwareVersion: 'v5.2.0-pqc-fast',
    lastHeartbeatMs: Date.now() - 8,
    uptimePct: 99.95,
    telemetry: {
      temperature: 88.2,
      vibrationRms: 4.88,
      pressureKpa: 310,
      actuatorDutyPct: 62.0,
      voltageV: 24.0
    }
  },
  {
    id: 'dev-robot-06',
    name: 'KUKA KR QUANTEC 6-Axis Robot Kinematic Wrapper',
    model: 'KR 210 R2700-2 KRC4 Controller',
    manufacturer: 'KUKA Robotics GmbH',
    deviceType: 'Robotic Cell',
    protocol: 'EtherCAT',
    endpoint: 'eth1:soem0 (500μs cycle)',
    status: 'online',
    samplingRateHz: 2000,
    edgeCluster: 'ZeroLabz Baremetal (Plant Alpha)',
    pqcCipherSuite: 'ML-KEM-1024 + AES-256-GCM',
    pqcKeyFingerprint: '0xaa70..01e9 (Kyber-1024 / FIPS-203)',
    registers: [
      { id: 'reg-17', registerAddress: 0x1A00, registerType: 'Input Register', name: 'TCP Cartesian X Velocity', dataType: 'float32', scale: 0.001, unit: 'm/s', currentValue: 1.84 },
      { id: 'reg-18', registerAddress: 0x1A02, registerType: 'Input Register', name: 'Joint Axis 3 Motor Torque', dataType: 'float32', scale: 0.1, unit: 'Nm', currentValue: 214.6 },
      { id: 'reg-19', registerAddress: 0x1A04, registerType: 'Input Register', name: 'E-Stop Interlock Loop', dataType: 'boolean', scale: 1, unit: 'state', currentValue: 1 }
    ],
    meanDecisionLatencyUs: 168,
    packetRateMsgsSec: 2400,
    bufferOverrunPolicy: 'Backpressure Hold',
    firmwareVersion: 'v3.3.4-rt',
    lastHeartbeatMs: Date.now() - 22,
    uptimePct: 99.91,
    telemetry: {
      temperature: 44.8,
      vibrationRms: 1.82,
      pressureKpa: 580,
      actuatorDutyPct: 76.5,
      voltageV: 400.0
    }
  }
];

export const INITIAL_WORKFLOWS: WorkflowRule[] = [
  {
    id: 'wf-rule-01',
    name: 'Sub-Millisecond Thermal Trip Safeguard',
    category: 'Safety Tripping',
    description: 'Instantaneous hydraulic solenoid shutoff if primary reactor thermal boundary exceeds 92°C to prevent runaway exothermic expansion.',
    priority: 'CRITICAL',
    slaUs: 350,
    sourceDevice: 'dev-plc-01',
    metric: 'temperature',
    operator: '>',
    threshold: 90.0,
    targetDevice: 'dev-act-03',
    actionCommand: 'VALVE_OVERRIDE_FAST_CLOSE',
    actionPayload: { targetSpoolMm: 0.0, dumpReliefActive: true, pqcAuditNonce: '0x9fa1' },
    enabled: true,
    executionCount: 14208,
    lastTriggeredAt: Date.now() - 482000,
    lastMeasuredLatencyUs: 214
  },
  {
    id: 'wf-rule-02',
    name: 'Turbine Vibro-Acoustic Resonance Shunt',
    category: 'Vibration Dampening',
    description: 'Direct DMA register interrupt to bypass auxiliary steam throttle within 250μs upon detecting shaft 1X radial peak above 28μm.',
    priority: 'CRITICAL',
    slaUs: 250,
    sourceDevice: 'dev-turbine-05',
    metric: 'vibrationRms',
    operator: '>',
    threshold: 5.5,
    targetDevice: 'dev-turbine-05',
    actionCommand: 'RESONANCE_BYPASS_ENGAGE',
    actionPayload: { dampingRate: 0.95, clampDurationMs: 120 },
    enabled: true,
    executionCount: 8940,
    lastTriggeredAt: Date.now() - 128000,
    lastMeasuredLatencyUs: 138
  },
  {
    id: 'wf-rule-03',
    name: 'High-Speed Assembly Robotic E-Stop Synchro',
    category: 'Kinematic Sync',
    description: 'Synchronous axis clamp and brake actuation across KUKA arm when optical conveyor slip exceeds tolerance window.',
    priority: 'HIGH',
    slaUs: 500,
    sourceDevice: 'dev-robot-06',
    metric: 'actuatorDutyPct',
    operator: '>',
    threshold: 95.0,
    targetDevice: 'dev-robot-06',
    actionCommand: 'KINEMATIC_DECEL_RAMP',
    actionPayload: { decelG: 4.8, dynamicBraking: true },
    enabled: true,
    executionCount: 2314,
    lastTriggeredAt: Date.now() - 1840000,
    lastMeasuredLatencyUs: 312
  },
  {
    id: 'wf-rule-04',
    name: 'Post-Quantum Ephemeral Session Re-Keying Protocol',
    category: 'Key Rotation',
    description: 'Rotates ML-KEM-1024 shared secrets when packet volume surpasses 1,000,000 frames or telemetry entropy deviates.',
    priority: 'NORMAL',
    slaUs: 800,
    sourceDevice: 'dev-sensor-02',
    metric: 'pressureKpa',
    operator: '>',
    threshold: 1800,
    targetDevice: 'dev-plc-01',
    actionCommand: 'PQC_ROTATE_EPHEMERAL_KEM',
    actionPayload: { kyberStrength: 1024, hybridDualKey: true },
    enabled: true,
    executionCount: 521,
    lastTriggeredAt: Date.now() - 3640000,
    lastMeasuredLatencyUs: 462
  }
];

export const INITIAL_CLUSTERS: CloudNodeCluster[] = [
  {
    id: 'cls-baremetal-01',
    name: 'ZeroLabz Real-Time Deterministic Mesh',
    provider: 'ZeroLabz Baremetal',
    region: 'Plant Alpha (On-Premises Low-Jitter)',
    nodeCount: 24,
    status: 'Nominal',
    ingressMsgSec: 14200,
    pqcTunnelActive: true,
    meanLatencyUs: 182
  },
  {
    id: 'cls-aws-02',
    name: 'AWS IoT Greengrass Production Fleet',
    provider: 'AWS Greengrass',
    region: 'us-east-1 (N. Virginia)',
    nodeCount: 16,
    status: 'Nominal',
    ingressMsgSec: 8900,
    pqcTunnelActive: true,
    meanLatencyUs: 640
  },
  {
    id: 'cls-azure-03',
    name: 'Azure IoT Edge Scalable Hub',
    provider: 'Azure IoT Edge',
    region: 'eastus2 (Virginia)',
    nodeCount: 12,
    status: 'Nominal',
    ingressMsgSec: 6400,
    pqcTunnelActive: true,
    meanLatencyUs: 710
  },
  {
    id: 'cls-gcp-04',
    name: 'Google Cloud Edge TPU Acceleration Mesh',
    provider: 'GCP Edge TPU',
    region: 'us-central1 (Iowa)',
    nodeCount: 8,
    status: 'Nominal',
    ingressMsgSec: 5100,
    pqcTunnelActive: true,
    meanLatencyUs: 580
  }
];
