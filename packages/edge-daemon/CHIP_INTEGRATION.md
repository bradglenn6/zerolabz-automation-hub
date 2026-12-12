# ZeroLabz Chip Foundry Integration (`@zerolabz/edge-daemon`)

`src/chip-sealer.ts` connects `@zerolabz/edge-daemon` to a co-located `lattice-chip-shell` (Phase 1 `/dev/shm`) or `lattice-daemon-shell` (Phase 2 UDS + sealed `memfd`) via `@zerolabz/chip-client`.

## 1. Install the SDK

From `C:\Users\ZeroLabz\zerolabz-automation-hub`:

```bash
npm install @zerolabz/chip-client -w @zerolabz/edge-daemon
```

## 2. Wire into `TelemetryWsServer` / `pollOnce()`

```ts
import { TelemetryChipSealer } from "./chip-sealer.js";

const sealer = new TelemetryChipSealer({
  mode: (process.env.LATTICE_CHIP_MODE as "shm" | "unix" | "off") ?? "shm",
  strict: process.env.NODE_ENV === "production",
});
await sealer.init();

// Inside your Modbus poll loop before broadcasting over WebSocket / MQTT:
const envelope = sealer.sealFrame(telemetryFrame);
wsServer.broadcast(envelope);

// On SIGTERM / shutdown:
sealer.close();
```

## 3. Environment Variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `LATTICE_CHIP_MODE` | `shm` | `shm` (Phase 1 Sidecar), `unix` (Phase 2 DaemonSet), or `off` |
| `LATTICE_CHIP_SHM` | `/zerolabz-lattice-chip0` | POSIX shared-memory ring name |
| `LATTICE_CHIP_SOCK` | `/run/zerolabz/chip.sock` | DaemonSet UDS path (`SCM_RIGHTS` sealed `memfd`) |
| `LATTICE_CHIP_METRICS_URL` | `http://127.0.0.1:9091` | Chip control/metrics endpoint |
| `LATTICE_CHIP_STRICT` | `false` | Set `true` in Linux/K8s production to fail closed if chip is absent |
