# ZeroLabz Automation Hub

Industrial telemetry and edge orchestration monorepo pairing sub-millisecond **Modbus TCP** acquisition with out-of-process **Post-Quantum Cryptography (PQC)** sealing via [ZeroLabz Chip Foundry](https://github.com/bradglenn6/zerolabz-chip-foundry) (`SPEC-LATTICE-WIRE-02`).

## Architecture

```mermaid
flowchart LR
  PLC["Modbus TCP PLC / Simulator"] -->|TCP :502| DAEMON["@zerolabz/edge-daemon (UID 65532)"]
  DAEMON <-->|"/dev/shm SPSC Ring (Zero-Copy IPC)"| CHIP["lattice-wire-chip:0.4.1 (mlock'd Secrets)"]
  DAEMON -->|"WebSocket :8080 (Telemetry + chipSecurity)"| UI["@zerolabz/hub-ui (Vite 8 + React)"]
  CHIP -->|"OpenMetrics :9091 (/healthz, /metrics)"| OBS["Prometheus / 3D Chip Studio"]
```

- **Zero Secrets in V8 Heap**: All ML-KEM-512 and ChaCha20-Poly1305 session keys stay locked inside `lattice-wire-chip`'s page-aligned `mlock` / `MADV_DONTDUMP` memory (`4096` locked bytes). `@zerolabz/edge-daemon` communicates exclusively through `@zerolabz/chip-client`'s native `/dev/shm` (Phase 1 sidecar) or UDS `memfd` (Phase 2 DaemonSet) IPC ring.
- **Per-Frame Provenance Binding**: Every outbound `TelemetryFrame` binds an 812-byte `SPEC-LATTICE-WIRE-02` AAD header (`deviceId`, `protocol`, `topic`, monotonic `seqNo`, and SHA-256 digest).
- **Graceful Dev / Fail-Closed Prod**: Automatically falls back to `passthrough` mode on Windows developer workstations when no Linux chip is present, and fails closed when `LATTICE_CHIP_STRICT=true`.

## Monorepo Packages

| Package | Role |
| :--- | :--- |
| `@zerolabz/shared-protocol` | Zod + TypeScript schemas for Modbus TCP function codes, register maps, endianness (`BE`, `LE`, `BE_WORD_SWAP`, `LE_WORD_SWAP`), `TelemetryFrame`, `ModbusWriteCommand`, and `mqttTopics`. |
| `@zerolabz/edge-daemon` | `modbus-serial` TCP poller (`hrtime.bigint()` microsecond latency), `MODBUS_SIMULATE=true` generator, `TelemetryChipSealer` (`@zerolabz/chip-client`), and `TelemetryWsServer` (`ws` on `:8080`). |
| `@zerolabz/hub-ui` | Vite 8 + React + Tailwind dashboard (`LiveModbusPanel`, `useTelemetryStream`, D3 latency heatmaps, predictive threshold simulator) displaying live `PQC-CHIP` status, epoch, seal latency (`µs`), ciphertext size, and AAD hash. |

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Live PQC Sidecar Pod (Podman / Linux `/dev/shm`)

Builds `zerolabz-edge-daemon:local` (compiling the native `@zerolabz/chip-client` IPC addon and running as non-root UID `65532`) and launches it in a shared `/dev/shm` pod alongside `ghcr.io/bradglenn6/lattice-wire-chip:0.4.1` with `LATTICE_CHIP_STRICT=true` and `MODBUS_SIMULATE=true`:

```bash
bash scripts/run-pqc-pod.sh
```

Live endpoints once started:
- **PQC-sealed WebSocket telemetry**: `ws://localhost:8080`
- **Software chip OpenMetrics & health**: `http://127.0.0.1:9091/metrics` and `http://127.0.0.1:9091/healthz`

Stop the pod:

```bash
MSYS_NO_PATHCONV=1 podman pod rm -f zerolabz-pqc-pod
```

### 3. Launch the Hub UI

```bash
npm run dev -w @zerolabz/hub-ui
```

Open `http://localhost:3000/` to view live Modbus telemetry alongside the `PQC-CHIP` session/epoch badge and `SPEC-LATTICE-WIRE-02` seal latency strip.

### 4. Local Edge Daemon (Direct Hardware or Passthrough Dev)

```bash
# Hardware PLC target
MODBUS_HOST=192.168.1.50 MODBUS_PORT=502 npm run start -w @zerolabz/edge-daemon

# Hardware-free local simulation (passthrough on Windows)
MODBUS_SIMULATE=true npm run start -w @zerolabz/edge-daemon
```

## Configuration

| Variable | Default | Description |
| :--- | :--- | :--- |
| `MODBUS_DEVICE_ID` | `plc-01` | Logical device identifier bound into frame metadata and AAD |
| `MODBUS_HOST` | `192.168.1.50` | Target Modbus TCP PLC IP address |
| `MODBUS_PORT` | `502` | Target Modbus TCP port |
| `MODBUS_UNIT_ID` | `1` | Modbus unit/slave ID |
| `MODBUS_POLL_MS` | `250` | Poll interval in milliseconds |
| `MODBUS_SIMULATE` | `false` | Set `true` to emit synthetic IEEE-754 float32 register frames |
| `WS_PORT` | `8080` | WebSocket server port for `hub-ui` |
| `LATTICE_CHIP_MODE` | `shm` | Chip IPC transport: `shm`, `unix`, or `off` |
| `LATTICE_CHIP_SHM` | `/zerolabz-lattice-chip0` | POSIX shared memory ring name (`shm` mode) |
| `LATTICE_CHIP_SOCK` | `/run/zerolabz/chip.sock` | DaemonSet Unix socket path (`unix` mode) |
| `LATTICE_CHIP_METRICS_URL` | `http://127.0.0.1:9091` | Chip control/metrics endpoint |
| `LATTICE_CHIP_STRICT` | `false` | Set `true` in production to fail closed if chip IPC is unavailable |

## Verification

```bash
npm run typecheck -w @zerolabz/edge-daemon
npm run build -w @zerolabz/hub-ui
```

## Related Projects

- [bradglenn6/zerolabz-chip-foundry](https://github.com/bradglenn6/zerolabz-chip-foundry) — Out-of-tree C++20 post-quantum software chip, Helm chart, and 3D/XR Studio
- [`@zerolabz/chip-client`](https://www.npmjs.com/package/@zerolabz/chip-client) — Zero-dependency Node.js/TypeScript IPC & Control SDK
- [bradglenn6/lattice-wire-native](https://github.com/bradglenn6/lattice-wire-native) — ACVP-verified NIST FIPS 203 ML-KEM-512 + ChaCha20-Poly1305 native addon (`@zerolabz/wire`)

---

Built by **Bradley Jones** · [ZeroLabz](https://zrolabz.com) · ORCID [0000-0002-5071-9051](https://orcid.org/0000-0002-5071-9051)
