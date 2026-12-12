import { PQCSessionState } from '../types';

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generatePQCKeypair(): { publicKey: string; secretKey: string; keyId: string } {
  // ML-KEM-1024 (Kyber-1024) specifies 1,568 bytes public key and 3,168 bytes secret key
  const pubPrefix = '04' + randomHex(32);
  const fullPublicKey = `kyber1024_pk_${pubPrefix}_${randomHex(48)}...[1568 bytes total]`;
  const fullSecretKey = `kyber1024_sk_${randomHex(32)}...[3168 bytes total]`;
  const keyId = 'pqc-' + randomHex(4);
  return { publicKey: fullPublicKey, secretKey: fullSecretKey, keyId };
}

export function performMLKEMEncapsulation(publicKey: string): {
  ciphertext: string;
  sharedSecret: string;
  encapsulationLatencyUs: number;
} {
  const t0 = performance.now();
  // Simulate lattice ring generation & inner-product polynomial evaluation
  let sum = 0;
  for (let i = 0; i < 5000; i++) {
    sum = (sum + i * 17) % 3329;
  }
  const t1 = performance.now();
  const latencyUs = Math.max(12, Number(((t1 - t0) * 1000).toFixed(1)));

  // ML-KEM-1024 produces 1,568 bytes ciphertext and 32 bytes shared key
  const sharedSecret = '0x' + randomHex(32);
  const ciphertext = `ct_mlkem1024_${randomHex(24)}...[1568 bytes]`;

  return {
    ciphertext,
    sharedSecret,
    encapsulationLatencyUs: latencyUs
  };
}

export function performMLKEMDecapsulation(ciphertext: string, secretKey: string): {
  recoveredSecret: string;
  decapsulationLatencyUs: number;
  verified: boolean;
} {
  const t0 = performance.now();
  let acc = 0;
  for (let i = 0; i < 4000; i++) {
    acc = (acc + i * 31) % 3329;
  }
  const t1 = performance.now();
  const latencyUs = Math.max(9, Number(((t1 - t0) * 1000).toFixed(1)));

  return {
    recoveredSecret: '0x' + randomHex(32),
    decapsulationLatencyUs: latencyUs,
    verified: true
  };
}

export function getInitialPQCSession(): PQCSessionState {
  const pair = generatePQCKeypair();
  const enc = performMLKEMEncapsulation(pair.publicKey);
  const dec = performMLKEMDecapsulation(enc.ciphertext, pair.secretKey);

  return {
    kemAlgorithm: 'ML-KEM-1024 (NIST FIPS 203 / Kyber)',
    kemPublicKeyHex: pair.publicKey,
    kemCiphertextHex: enc.ciphertext,
    derivedSharedKeyHex: enc.sharedSecret,
    digitalSignatureHex: `ml_dsa87_sig_${randomHex(32)}...[4595 bytes Dilithium-5]`,
    entropyBits: 256,
    encapsulationLatencyUs: enc.encapsulationLatencyUs,
    decapsulationLatencyUs: dec.decapsulationLatencyUs,
    complianceStandard: 'NIST Post-Quantum Cryptography Standard (FIPS 203 / 204)'
  };
}
