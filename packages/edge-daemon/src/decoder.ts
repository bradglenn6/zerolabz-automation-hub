import type { Endianness, ModbusRegisterDef } from '@zerolabz/shared-protocol';

export function decodeRegisterWords(
  words: number[],
  reg: ModbusRegisterDef,
): number | boolean {
  if (reg.dataType === 'bool') {
    return Boolean(words[0]);
  }

  const byteLen = words.length * 2;
  const buf = Buffer.alloc(byteLen);
  const reverseWords =
    reg.endianness === 'BE_WORD_SWAP' || reg.endianness === 'LE';
  const littleEndianBytes =
    reg.endianness === 'LE' || reg.endianness === 'LE_WORD_SWAP';

  const ordered = reverseWords ? [...words].reverse() : words;

  for (let i = 0; i < ordered.length; i++) {
    const word = ordered[i] & 0xffff;
    if (littleEndianBytes) {
      buf.writeUInt16LE(word, i * 2);
    } else {
      buf.writeUInt16BE(word, i * 2);
    }
  }

  let rawVal: number;
  switch (reg.dataType) {
    case 'int16':
      rawVal = buf.readInt16BE(0);
      break;
    case 'uint16':
      rawVal = buf.readUInt16BE(0);
      break;
    case 'int32':
      rawVal = buf.readInt32BE(0);
      break;
    case 'uint32':
      rawVal = buf.readUInt32BE(0);
      break;
    case 'float32':
      rawVal = buf.readFloatBE(0);
      break;
    case 'int64':
      rawVal = Number(buf.readBigInt64BE(0));
      break;
    case 'uint64':
      rawVal = Number(buf.readBigUInt64BE(0));
      break;
    case 'float64':
      rawVal = buf.readDoubleBE(0);
      break;
  }

  return rawVal * reg.scale + reg.offset;
}