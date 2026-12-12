# Build from the zerolabz-automation-hub monorepo root:
#   podman build -f packages/edge-daemon/Dockerfile -t zerolabz-edge-daemon:local .
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared-protocol/package.json ./packages/shared-protocol/
COPY packages/edge-daemon/package.json ./packages/edge-daemon/

RUN npm install --workspace=@zerolabz/shared-protocol --workspace=@zerolabz/edge-daemon --include-workspace-root \
  && npm rebuild @zerolabz/chip-client \
  && test -f node_modules/@zerolabz/chip-client/build/Release/zerolabz_chip_ipc.node

COPY packages/shared-protocol ./packages/shared-protocol
COPY packages/edge-daemon ./packages/edge-daemon

RUN npm run build -w @zerolabz/shared-protocol --if-present \
  && chown -R 65532:65532 /app

# Match distroless non-root UID of ghcr.io/bradglenn6/lattice-wire-chip:0.4.1
# so both containers share 0600 /dev/shm ring access inside a Podman/K8s pod.
USER 65532:65532
ENV HOME=/tmp
ENV NODE_ENV=production
ENV WS_PORT=8080

EXPOSE 8080

CMD ["npm", "run", "start", "-w", "@zerolabz/edge-daemon"]
