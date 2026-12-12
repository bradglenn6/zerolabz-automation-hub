import ModbusRTU from 'modbus-serial';
import {
  MODBUS_FUNCTION_CODES,
  ModbusDeviceConfigSchema,
  REGISTER_WORD_COUNT,
  TelemetryFrameSchema,
  mqttTopics,
  type ModbusDeviceConfig,
  type ModbusRegisterDef,
  type TelemetryFrame,
  type TelemetrySample,
} from '@zerolabz/shared-protocol';
import { decodeRegisterWords } from './decoder.js';
import { TelemetryWsServer } from './wsBridge.js';
import { TelemetryChipSealer } from './chip-sealer.js';

function simulateRegister(
  reg: ModbusRegisterDef,
  sequence: number,
): TelemetrySample {
  if (reg.dataType === 'bool') {
    const val = sequence % 2 === 0;
    return {
      tagId: reg.id,
      value: val,
      unit: reg.unit,
      quality: 'GOOD',
      raw: [val ? 1 : 0],
    };
  }

  const wave = 6.2 + Math.sin(sequence * 0.25) * 0.35 + ((sequence % 5) - 2) * 0.02;
  const value = Number(wave.toFixed(3));
  const buf = Buffer.alloc(4);
  buf.writeFloatBE(value, 0);
  const raw =
    reg.dataType === 'float32'
      ? [buf.readUInt16BE(0), buf.readUInt16BE(2)]
      : [Math.max(0, Math.round(value * 100)) & 0xffff];

  return {
    tagId: reg.id,
    value,
    unit: reg.unit,
    quality: 'GOOD',
    raw,
  };
}

async function readRegister(
  client: ModbusRTU,
  reg: ModbusRegisterDef,
): Promise<TelemetrySample> {
  const count = REGISTER_WORD_COUNT[reg.dataType];

  try {
    let raw: number[];
    switch (reg.functionCode) {
      case MODBUS_FUNCTION_CODES.READ_COILS: {
        const res = await client.readCoils(reg.address, 1);
        raw = [res.data[0] ? 1 : 0];
        break;
      }
      case MODBUS_FUNCTION_CODES.READ_DISCRETE_INPUTS: {
        const res = await client.readDiscreteInputs(reg.address, 1);
        raw = [res.data[0] ? 1 : 0];
        break;
      }
      case MODBUS_FUNCTION_CODES.READ_HOLDING_REGISTERS: {
        const res = await client.readHoldingRegisters(reg.address, count);
        raw = res.data;
        break;
      }
      case MODBUS_FUNCTION_CODES.READ_INPUT_REGISTERS: {
        const res = await client.readInputRegisters(reg.address, count);
        raw = res.data;
        break;
      }
      default:
        throw new Error(`Unsupported read function code: ${reg.functionCode}`);
    }

    return {
      tagId: reg.id,
      value: decodeRegisterWords(raw, reg),
      unit: reg.unit,
      quality: 'GOOD',
      raw,
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error && err.message.toLowerCase().includes('timed out');
    return {
      tagId: reg.id,
      value: reg.dataType === 'bool' ? false : 0,
      unit: reg.unit,
      quality: isTimeout ? 'BAD_TIMEOUT' : 'BAD_EXCEPTION',
    };
  }
}

export class ModbusTcpPoller {
  private client = new ModbusRTU();
  private sequence = 0;
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly config: ModbusDeviceConfig,
    private readonly onFrame: (topic: string, frame: TelemetryFrame) => void,
    private readonly simulate = false,
  ) {}

  start(): void {
    this.running = true;
    this.scheduleNext(0);
  }

  stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    if (!this.simulate) {
      this.client.close(() => {});
    }
  }

  private async connect(): Promise<void> {
    if (this.client.isOpen) return;
    await this.client.connectTCP(this.config.host, { port: this.config.port });
    this.client.setID(this.config.unitId);
    this.client.setTimeout(this.config.timeoutMs);
  }

  private scheduleNext(delayMs: number): void {
    if (!this.running) return;
    this.timer = setTimeout(() => void this.pollOnce(), delayMs);
  }

  private async pollOnce(): Promise<void> {
    const startNs = process.hrtime.bigint();
    try {
      const samples: TelemetrySample[] = [];
      if (this.simulate) {
        for (const reg of this.config.registers) {
          samples.push(simulateRegister(reg, this.sequence));
        }
      } else {
        await this.connect();
        for (const reg of this.config.registers) {
          samples.push(await readRegister(this.client, reg));
        }
      }

      const pollLatencyUs = Number(process.hrtime.bigint() - startNs) / 1000;
      const frame = TelemetryFrameSchema.parse({
        schemaVersion: '1.0',
        deviceId: this.config.deviceId,
        protocol: 'modbus-tcp',
        timestampMs: Date.now(),
        pollLatencyUs,
        sequence: this.sequence++,
        samples,
      });

      this.onFrame(mqttTopics.telemetry(this.config.deviceId), frame);
    } catch (err) {
      console.error(`[${this.config.deviceId}] Poll failed:`, err);
      if (!this.simulate) {
        this.client.close(() => {});
      }
    } finally {
      this.scheduleNext(this.config.pollIntervalMs);
    }
  }
}

async function main(): Promise<void> {
  const simulate = process.env.MODBUS_SIMULATE === 'true';

  // Example entrypoint driven by env vars for target hardware
  const deviceConfig = ModbusDeviceConfigSchema.parse({
    deviceId: process.env.MODBUS_DEVICE_ID ?? 'plc-01',
    name: process.env.MODBUS_DEVICE_NAME ?? 'Primary PLC',
    host: process.env.MODBUS_HOST ?? '192.168.1.50',
    port: Number(process.env.MODBUS_PORT ?? 502),
    unitId: Number(process.env.MODBUS_UNIT_ID ?? 1),
    pollIntervalMs: Number(process.env.MODBUS_POLL_MS ?? 250),
    registers: [
      {
        id: 'line_pressure_bar',
        address: 0,
        functionCode: MODBUS_FUNCTION_CODES.READ_HOLDING_REGISTERS,
        dataType: 'float32',
        endianness: 'BE',
        scale: 1,
        unit: 'bar',
      },
    ],
  });

  const chipSealer = new TelemetryChipSealer();
  const chipActive = await chipSealer.init();
  console.log(
    `[chip-sealer] mode=${chipActive ? 'pqc-chip' : 'passthrough'} session=${chipSealer.activeSessionId} epoch=${chipSealer.activeEpochId} simulate=${simulate}`,
  );

  const wsServer = new TelemetryWsServer(Number(process.env.WS_PORT ?? 8080));

  const poller = new ModbusTcpPoller(
    deviceConfig,
    (topic, frame) => {
      const sealed = chipSealer.sealFrame({ ...frame, topic });
      const { frame: _omitPlaintext, ...chipSecurity } = sealed;
      if (chipSecurity.seqNo === '1' || Number(chipSecurity.seqNo) % 20 === 0) {
        console.log(
          `[chip-sealer] seq=${chipSecurity.seqNo} mode=${chipSecurity.mode} session=${chipSecurity.sessionId} epoch=${chipSecurity.epochId} sealLatencyUs=${chipSecurity.sealLatencyUs.toFixed(2)} aad=${chipSecurity.aadSha256.slice(0, 12)}...`,
        );
      }
      wsServer.broadcast(topic, frame, chipSecurity);
    },
    simulate,
  );

  const shutdown = () => {
    poller.stop();
    wsServer.close();
    chipSealer.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  poller.start();
}

void main();
