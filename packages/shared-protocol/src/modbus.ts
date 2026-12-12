import { z } from 'zod';

export const MODBUS_FUNCTION_CODES = {
  READ_COILS: 1,
  READ_DISCRETE_INPUTS: 2,
  READ_HOLDING_REGISTERS: 3,
  READ_INPUT_REGISTERS: 4,
  WRITE_SINGLE_COIL: 5,
  WRITE_SINGLE_REGISTER: 6,
  WRITE_MULTIPLE_COILS: 15,
  WRITE_MULTIPLE_REGISTERS: 16,
} as const;

export const ModbusFunctionCodeSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(15),
  z.literal(16),
]);

export const RegisterDataTypeSchema = z.enum([
  'bool',
  'int16',
  'uint16',
  'int32',
  'uint32',
  'float32',
  'int64',
  'uint64',
  'float64',
]);

export const EndiannessSchema = z.enum([
  'BE',           // Big-endian bytes, high word first (standard Modbus)
  'LE',           // Little-endian bytes, low word first
  'BE_WORD_SWAP', // Big-endian bytes, low word first (common in PLCs)
  'LE_WORD_SWAP', // Little-endian bytes, high word first
]);

export const ModbusRegisterDefSchema = z.object({
  id: z.string().min(1),
  address: z.number().int().min(0).max(65535),
  functionCode: ModbusFunctionCodeSchema,
  dataType: RegisterDataTypeSchema,
  endianness: EndiannessSchema.default('BE'),
  scale: z.number().default(1),
  offset: z.number().default(0),
  unit: z.string().optional(),
  writable: z.boolean().default(false),
});

export const ModbusDeviceConfigSchema = z.object({
  deviceId: z.string().min(1),
  name: z.string().min(1),
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535).default(502),
  unitId: z.number().int().min(0).max(255).default(1),
  pollIntervalMs: z.number().int().min(10).default(250),
  timeoutMs: z.number().int().min(50).default(1000),
  registers: z.array(ModbusRegisterDefSchema).min(1),
});

export type ModbusFunctionCode = z.infer<typeof ModbusFunctionCodeSchema>;
export type RegisterDataType = z.infer<typeof RegisterDataTypeSchema>;
export type Endianness = z.infer<typeof EndiannessSchema>;
export type ModbusRegisterDef = z.infer<typeof ModbusRegisterDefSchema>;
export type ModbusDeviceConfig = z.infer<typeof ModbusDeviceConfigSchema>;

export const REGISTER_WORD_COUNT: Record<RegisterDataType, number> = {
  bool: 1,
  int16: 1,
  uint16: 1,
  int32: 2,
  uint32: 2,
  float32: 2,
  int64: 4,
  uint64: 4,
  float64: 4,
};