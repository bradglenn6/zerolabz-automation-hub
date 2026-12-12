import { z } from 'zod';

export const TelemetryQualitySchema = z.enum([
  'GOOD',
  'BAD_TIMEOUT',
  'BAD_EXCEPTION',
  'UNCERTAIN',
]);

export const TelemetrySampleSchema = z.object({
  tagId: z.string().min(1),
  value: z.union([z.number(), z.boolean()]),
  unit: z.string().optional(),
  quality: TelemetryQualitySchema,
  raw: z.array(z.number().int()).optional(),
});

export const TelemetryFrameSchema = z.object({
  schemaVersion: z.literal('1.0'),
  deviceId: z.string().min(1),
  protocol: z.literal('modbus-tcp'),
  timestampMs: z.number().int().nonnegative(),
  pollLatencyUs: z.number().nonnegative(),
  sequence: z.number().int().nonnegative(),
  samples: z.array(TelemetrySampleSchema),
  pqcKeyId: z.string().optional(),
});

export const ModbusWriteCommandSchema = z.object({
  commandId: z.string().min(1),
  deviceId: z.string().min(1),
  tagId: z.string().min(1),
  value: z.union([z.number(), z.boolean()]),
  issuedAtMs: z.number().int().nonnegative(),
});

export type TelemetryQuality = z.infer<typeof TelemetryQualitySchema>;
export type TelemetrySample = z.infer<typeof TelemetrySampleSchema>;
export type TelemetryFrame = z.infer<typeof TelemetryFrameSchema>;
export type ModbusWriteCommand = z.infer<typeof ModbusWriteCommandSchema>;

export const mqttTopics = {
  telemetry: (deviceId: string) => `zerolabz/v1/telemetry/${deviceId}`,
  command: (deviceId: string) => `zerolabz/v1/command/${deviceId}`,
  status: (deviceId: string) => `zerolabz/v1/status/${deviceId}`,
} as const;