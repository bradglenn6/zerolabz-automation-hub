import { TelemetryPacket, DeviceWrapper } from '../types';

type PacketListener = (packet: TelemetryPacket) => void;

class TelemetryEngine {
  private listeners: Set<PacketListener> = new Set();
  private intervalId: any = null;
  private isRunning: boolean = true;
  private packetsPerSecond: number = 20; // default live UI stream rate
  private packetCount: number = 0;

  constructor() {
    this.start();
  }

  public subscribe(listener: PacketListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setRate(ratePerSecond: number) {
    this.packetsPerSecond = Math.max(1, Math.min(500, ratePerSecond));
    if (this.isRunning) {
      this.stop();
      this.start();
    }
  }

  public getRate(): number {
    return this.packetsPerSecond;
  }

  public getPacketCount(): number {
    return this.packetCount;
  }

  public toggle(): boolean {
    if (this.isRunning) {
      this.stop();
    } else {
      this.start();
    }
    return this.isRunning;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public start() {
    if (this.intervalId) clearInterval(this.intervalId);
    this.isRunning = true;
    const intervalMs = Math.max(10, Math.floor(1000 / this.packetsPerSecond));
    this.intervalId = setInterval(() => {
      this.emitRandomPacket();
    }, intervalMs);
  }

  public stop() {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public injectPacket(customPacket: Partial<TelemetryPacket>) {
    const packet: TelemetryPacket = {
      id: `pkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: Date.now(),
      topic: customPacket.topic || 'zerolabz/manual/inject',
      deviceId: customPacket.deviceId || 'dev-plc-01',
      deviceName: customPacket.deviceName || 'Injected Device',
      protocol: customPacket.protocol || 'Modbus TCP',
      qos: customPacket.qos !== undefined ? customPacket.qos : 1,
      pqEncrypted: customPacket.pqEncrypted ?? true,
      latencyUs: customPacket.latencyUs || Math.floor(120 + Math.random() * 250),
      payload: customPacket.payload || { status: 'nominal', value: 42 }
    };

    this.packetCount++;
    this.listeners.forEach((fn) => fn(packet));
    return packet;
  }

  private emitRandomPacket() {
    const devices = [
      { id: 'dev-plc-01', name: 'Siemens S7-1500 Controller', protocol: 'PROFINET' as const, baseTopic: 'zerolabz/plant-alpha/plc-01' },
      { id: 'dev-sensor-02', name: 'Honeywell Chromatograph Pod', protocol: 'Modbus TCP' as const, baseTopic: 'zerolabz/plant-alpha/chromatograph-02' },
      { id: 'dev-act-03', name: 'Moog High-Speed Servo Actuator', protocol: 'CANopen' as const, baseTopic: 'zerolabz/plant-alpha/actuator-03' },
      { id: 'dev-power-04', name: 'Schneider ION9000 Analyzer', protocol: 'Modbus TCP' as const, baseTopic: 'zerolabz/substation/grid-04' },
      { id: 'dev-turbine-05', name: 'Bently Nevada Vibration Rack', protocol: 'Modbus RTU' as const, baseTopic: 'zerolabz/plant-beta/turbine-05' },
      { id: 'dev-robot-06', name: 'KUKA KR QUANTEC Robot Cell', protocol: 'EtherCAT' as const, baseTopic: 'zerolabz/assembly/kuka-06' }
    ];

    const dev = devices[Math.floor(Math.random() * devices.length)];
    const qosOptions: (0 | 1 | 2)[] = [1, 1, 2, 0];
    const qos = qosOptions[Math.floor(Math.random() * qosOptions.length)];

    // Generate realistic sub-millisecond edge latency (typically 110μs to 420μs)
    const baseLatency = dev.protocol === 'EtherCAT' ? 140 : dev.protocol === 'CANopen' ? 160 : 210;
    const latencyUs = Math.floor(baseLatency + (Math.random() - 0.5) * 80);

    const subtopics = ['telemetry', 'state', 'diagnostics', 'trip_monitor'];
    const subtopic = subtopics[Math.floor(Math.random() * subtopics.length)];
    const topic = `${dev.baseTopic}/${subtopic}`;

    let payload: Record<string, any> = {};
    if (dev.id === 'dev-plc-01') {
      payload = {
        coolantFlowLpm: Number((42 + Math.sin(Date.now() / 2000) * 4).toFixed(1)),
        coreTempC: Number((72 + Math.cos(Date.now() / 3000) * 3).toFixed(1)),
        busPressureBar: Number((6.2 + Math.random() * 0.1).toFixed(2)),
        tripSolenoid: 0
      };
    } else if (dev.id === 'dev-turbine-05') {
      payload = {
        vibePeakUm: Number((18.2 + Math.random() * 1.4).toFixed(2)),
        radialAmplitudeUm: Number((9.1 + Math.random() * 0.8).toFixed(2)),
        bearingTempC: Number((88.0 + Math.random() * 0.5).toFixed(1))
      };
    } else if (dev.id === 'dev-act-03') {
      payload = {
        spoolMm: Number((42.18 + Math.sin(Date.now() / 1000) * 1.2).toFixed(3)),
        hydraulicBar: Number((210.2 + Math.random() * 1.5).toFixed(1)),
        dutyPct: 91.8
      };
    } else {
      payload = {
        ch4MolePct: Number((91.4 + Math.random() * 0.2).toFixed(2)),
        catalystBedKpa: Number((1140 + Math.random() * 5).toFixed(1)),
        lineVoltageV: Number((480 + Math.random() * 0.8).toFixed(1))
      };
    }

    const packet: TelemetryPacket = {
      id: `pkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: Date.now(),
      topic,
      deviceId: dev.id,
      deviceName: dev.name,
      protocol: dev.protocol,
      qos,
      pqEncrypted: true,
      latencyUs,
      payload
    };

    this.packetCount++;
    this.listeners.forEach((fn) => fn(packet));
  }
}

export const telemetryEngine = new TelemetryEngine();
