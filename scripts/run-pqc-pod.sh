#!/usr/bin/env bash
set -euo pipefail

POD_NAME="zerolabz-pqc-pod"
CHIP_IMAGE="ghcr.io/bradglenn6/lattice-wire-chip:0.4.1"
DAEMON_IMAGE="zerolabz-edge-daemon:local"

echo "[1/4] Building ${DAEMON_IMAGE} (Linux + native @zerolabz/chip-client)..."
MSYS_NO_PATHCONV=1 podman build -f packages/edge-daemon/Dockerfile -t "${DAEMON_IMAGE}" .

echo "[2/4] Recreating Podman pod ${POD_NAME} (shared /dev/shm + ports 8080 & 9091)..."
MSYS_NO_PATHCONV=1 podman pod rm -f "${POD_NAME}" >/dev/null 2>&1 || true
MSYS_NO_PATHCONV=1 podman pod create \
  --name "${POD_NAME}" \
  --shm-size=64m \
  -p 8080:8080 \
  -p 9091:9091

echo "[3/4] Starting lattice-wire-chip:0.4.1 sidecar..."
MSYS_NO_PATHCONV=1 podman run -d \
  --pod "${POD_NAME}" \
  --name zerolabz-chip-sidecar \
  --cap-drop=ALL \
  --cap-add=IPC_LOCK \
  --read-only \
  "${CHIP_IMAGE}" \
  /usr/local/bin/lattice-chip-shell \
  --shm /zerolabz-lattice-chip0 \
  --metrics-port 9091 \
  --metrics-cors

for i in $(seq 1 20); do
  if curl -sf http://127.0.0.1:9091/healthz >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

echo "[4/4] Starting edge-daemon (MODBUS_SIMULATE=true, LATTICE_CHIP_STRICT=true)..."
MSYS_NO_PATHCONV=1 podman run -d \
  --pod "${POD_NAME}" \
  --name zerolabz-edge-daemon \
  -e MODBUS_SIMULATE=true \
  -e LATTICE_CHIP_MODE=shm \
  -e LATTICE_CHIP_SHM=/zerolabz-lattice-chip0 \
  -e LATTICE_CHIP_METRICS_URL=http://127.0.0.1:9091 \
  -e LATTICE_CHIP_STRICT=true \
  "${DAEMON_IMAGE}"

sleep 2

echo ""
echo "=== edge-daemon logs ==="
MSYS_NO_PATHCONV=1 podman logs zerolabz-edge-daemon

echo ""
echo "=== lattice-wire-chip /metrics ==="
curl -s http://127.0.0.1:9091/metrics | grep -E "zerolabz_chip_(frames_processed_total|active_sessions|active_epoch|locked_secret_bytes)"

echo ""
echo "Live endpoints:"
echo "  WebSocket telemetry (PQC-sealed): ws://localhost:8080"
echo "  Chip OpenMetrics & Studio bridge: http://127.0.0.1:9091/metrics"
echo "  Stop pod: MSYS_NO_PATHCONV=1 podman pod rm -f ${POD_NAME}"
