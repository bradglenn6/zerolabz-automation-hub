import { WebSocket, WebSocketServer } from 'ws';
import type { TelemetryFrame } from '@zerolabz/shared-protocol';
import type { SealedTelemetryEnvelope } from './chip-sealer.js';

export type TelemetryChipMetadata = Omit<
  SealedTelemetryEnvelope<TelemetryFrame>,
  'frame'
>;

export interface TelemetryEnvelope {
  topic: string;
  frame: TelemetryFrame;
  chipSecurity?: TelemetryChipMetadata;
}

export class TelemetryWsServer {
  private readonly wss: WebSocketServer;
  private lastEnvelope: string | null = null;

  constructor(port = 8080) {
    this.wss = new WebSocketServer({ port });
    this.wss.on('connection', (socket) => {
      if (this.lastEnvelope && socket.readyState === WebSocket.OPEN) {
        socket.send(this.lastEnvelope);
      }
    });
    console.log(`[ws-bridge] listening on ws://localhost:${port}`);
  }

  broadcast(
    topic: string,
    frame: TelemetryFrame,
    chipSecurity?: TelemetryChipMetadata,
  ): void {
    const envelope: TelemetryEnvelope = chipSecurity
      ? { topic, frame, chipSecurity }
      : { topic, frame };
    const payload = JSON.stringify(envelope);
    this.lastEnvelope = payload;

    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }

  close(): void {
    this.wss.close();
  }
}
