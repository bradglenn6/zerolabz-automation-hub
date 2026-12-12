/**
 * ZeroLabz Automation Hub — Post-Quantum Software Chip Telemetry Sealer
 * Place at: packages/edge-daemon/src/chip-sealer.ts
 *
 * Wraps outbound TelemetryFrame payloads via @zerolabz/chip-client over zero-copy
 * /dev/shm (Phase 1 Sidecar) or UDS + sealed memfd (Phase 2 DaemonSet).
 *
 * Security invariants:
 *   - Zero ML-KEM-512 or ChaCha20-Poly1305 keys ever enter Node.js V8 heap.
 *   - Every frame binds an 812-byte SPEC-LATTICE-WIRE-02 AAD containing
 *     device/protocol metadata and monotonic sequence number.
 *   - Fails closed when `strict: true`; falls back cleanly to `passthrough`
 *     on Windows dev machines when `strict: false` (default).
 */

import crypto from "node:crypto";

export const WIRE02_AAD_LEN = 812;
export const MLKEM512_PUBLIC_KEY_LEN = 800;

export type ChipTransportMode = "shm" | "unix" | "off";

export interface ChipSealerOptions {
  mode?: ChipTransportMode;
  shmName?: string;
  sockPath?: string;
  metricsUrl?: string;
  /** Peer ML-KEM-512 800-byte encapsulation key (defaults to deterministic test key if omitted in dev). */
  peerPublicKey?: Uint8Array;
  /** If true, throw if the Linux software chip cannot be reached (recommended in production). */
  strict?: boolean;
}

export interface SealedTelemetryEnvelope<T = unknown> {
  mode: "pqc-chip" | "passthrough";
  sessionId: number;
  epochId: number;
  seqNo: string;
  sealLatencyUs: number;
  aadSha256: string;
  ciphertextBase64?: string;
  frame?: T;
}

interface ChipClientLike {
  encapsulate(peerPublicKey: Uint8Array): { sessionId: number; epochId: number; ciphertext: Uint8Array };
  seal1Rtt(sessionId: number, seqNo: bigint, plaintext: Uint8Array, aad: Uint8Array): Uint8Array;
  open1Rtt(sessionId: number, seqNo: bigint, ciphertext: Uint8Array, aad: Uint8Array): Uint8Array;
  close(): void;
}

interface ChipControlLike {
  healthz(): Promise<boolean>;
  readyz(): Promise<boolean>;
  rotateEpoch(): Promise<{ active_epoch: number }>;
  metrics(): Promise<{ raw: string; values: Record<string, number> }>;
}

/**
 * Deterministically construct an 812-byte SPEC-LATTICE-WIRE-02 AAD header
 * binding industrial telemetry provenance (deviceId, protocol, topic, seqNo).
 */
export function buildTelemetryAad(meta: {
  deviceId?: string;
  protocol?: string;
  topic?: string;
  seqNo: bigint;
}): Uint8Array {
  const aad = new Uint8Array(WIRE02_AAD_LEN);
  const header = JSON.stringify({
    spec: "SPEC-LATTICE-WIRE-02",
    deviceId: meta.deviceId ?? "plc-0",
    protocol: meta.protocol ?? "modbus-tcp",
    topic: meta.topic ?? "zerolabz/telemetry",
    seqNo: meta.seqNo.toString(),
  });
  const encoded = new TextEncoder().encode(header);
  aad.set(encoded.subarray(0, Math.min(encoded.byteLength, WIRE02_AAD_LEN - 32)), 0);
  const digest = crypto.createHash("sha256").update(encoded).digest();
  aad.set(digest, WIRE02_AAD_LEN - 32);
  return aad;
}

export class TelemetryChipSealer {
  private readonly opts: Required<Omit<ChipSealerOptions, "peerPublicKey">> & { peerPublicKey: Uint8Array };
  private client: ChipClientLike | null = null;
  private control: ChipControlLike | null = null;
  private sessionId = 0;
  private epochId = 0;
  private seqNo = 0n;
  private kemCiphertext: Uint8Array | null = null;

  constructor(options: ChipSealerOptions = {}) {
    const envMode = (process.env.LATTICE_CHIP_MODE as ChipTransportMode | undefined) ?? "shm";
    this.opts = {
      mode: options.mode ?? envMode,
      shmName: options.shmName ?? process.env.LATTICE_CHIP_SHM ?? "/zerolabz-lattice-chip0",
      sockPath: options.sockPath ?? process.env.LATTICE_CHIP_SOCK ?? "/run/zerolabz/chip.sock",
      metricsUrl: options.metricsUrl ?? process.env.LATTICE_CHIP_METRICS_URL ?? "http://127.0.0.1:9091",
      strict: options.strict ?? process.env.LATTICE_CHIP_STRICT === "true",
      peerPublicKey: options.peerPublicKey ?? new Uint8Array(MLKEM512_PUBLIC_KEY_LEN).fill(0x42),
    };
  }

  get isChipActive(): boolean {
    return this.client !== null && this.sessionId > 0;
  }

  get activeSessionId(): number {
    return this.sessionId;
  }

  get activeEpochId(): number {
    return this.epochId;
  }

  get handshakeCiphertext(): Uint8Array | null {
    return this.kemCiphertext;
  }

  async init(): Promise<boolean> {
    if (this.opts.mode === "off") return false;
    try {
      const mod = await import("@zerolabz/chip-client");
      this.control = new mod.ChipControlClient(this.opts.metricsUrl);
      this.client =
        this.opts.mode === "unix"
          ? mod.ChipClient.connectUnix(this.opts.sockPath)
          : mod.ChipClient.connectShm(this.opts.shmName);

      const enc = this.client.encapsulate(this.opts.peerPublicKey);
      this.sessionId = enc.sessionId;
      this.epochId = enc.epochId;
      this.kemCiphertext = enc.ciphertext;
      return true;
    } catch (err) {
      this.client = null;
      this.sessionId = 0;
      if (this.opts.strict) {
        throw new Error(
          `[TelemetryChipSealer] strict mode enabled but failed to connect (${this.opts.mode}): ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
      return false;
    }
  }

  sealFrame<T extends { deviceId?: string; protocol?: string; topic?: string }>(
    frame: T
  ): SealedTelemetryEnvelope<T> {
    this.seqNo += 1n;
    const seq = this.seqNo;
    const aad = buildTelemetryAad({
      deviceId: frame.deviceId,
      protocol: frame.protocol,
      topic: frame.topic,
      seqNo: seq,
    });
    const aadSha256 = crypto.createHash("sha256").update(aad).digest("hex");

    if (!this.client || this.sessionId === 0) {
      return {
        mode: "passthrough",
        sessionId: 0,
        epochId: 0,
        seqNo: seq.toString(),
        sealLatencyUs: 0,
        aadSha256,
        frame,
      };
    }

    const plaintext = new TextEncoder().encode(JSON.stringify(frame));
    const t0 = process.hrtime.bigint();
    const sealed = this.client.seal1Rtt(this.sessionId, seq, plaintext, aad);
    const t1 = process.hrtime.bigint();
    const sealLatencyUs = Number(t1 - t0) / 1000;

    return {
      mode: "pqc-chip",
      sessionId: this.sessionId,
      epochId: this.epochId,
      seqNo: seq.toString(),
      sealLatencyUs,
      aadSha256,
      ciphertextBase64: Buffer.from(sealed).toString("base64"),
    };
  }

  openEnvelope<T = unknown>(
    envelope: SealedTelemetryEnvelope<T>,
    meta: { deviceId?: string; protocol?: string; topic?: string }
  ): T {
    if (envelope.mode === "passthrough") {
      if (envelope.frame === undefined) throw new Error("Missing plaintext frame in passthrough envelope");
      return envelope.frame;
    }
    if (!this.client || !envelope.ciphertextBase64) {
      throw new Error("Cannot open pqc-chip envelope without active ChipClient");
    }
    const seq = BigInt(envelope.seqNo);
    const aad = buildTelemetryAad({
      deviceId: meta.deviceId,
      protocol: meta.protocol,
      topic: meta.topic,
      seqNo: seq,
    });
    const ct = new Uint8Array(Buffer.from(envelope.ciphertextBase64, "base64"));
    const pt = this.client.open1Rtt(envelope.sessionId, seq, ct, aad);
    return JSON.parse(new TextDecoder().decode(pt)) as T;
  }

  async rotateEpoch(): Promise<number> {
    if (!this.control) throw new Error("ChipControlClient not initialized");
    const res = await this.control.rotateEpoch();
    this.epochId = res.active_epoch;
    return res.active_epoch;
  }

  async getControlMetrics(): Promise<{ raw: string; values: Record<string, number> }> {
    if (!this.control) throw new Error("ChipControlClient not initialized");
    return this.control.metrics();
  }

  close(): void {
    if (this.client) {
      this.client.close();
      this.client = null;
      this.sessionId = 0;
    }
  }
}
