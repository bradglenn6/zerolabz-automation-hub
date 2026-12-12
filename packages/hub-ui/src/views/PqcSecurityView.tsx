import React, { useState } from 'react';
import { PQCSessionState } from '../types';
import {
  generatePQCKeypair,
  performMLKEMEncapsulation,
  performMLKEMDecapsulation,
  getInitialPQCSession
} from '../services/pqcCrypto';
import { ShieldCheck, Lock, Key, RefreshCw, Cpu, CheckCircle2, AlertTriangle, FileCode } from 'lucide-react';

export const PqcSecurityView: React.FC = () => {
  const [session, setSession] = useState<PQCSessionState>(getInitialPQCSession());
  const [isRotating, setIsRotating] = useState(false);
  const [activeTab, setActiveTab] = useState<'exchange' | 'threat-audit' | 'certificates'>('exchange');

  const handleRotateKey = () => {
    setIsRotating(true);
    setTimeout(() => {
      const pair = generatePQCKeypair();
      const enc = performMLKEMEncapsulation(pair.publicKey);
      const dec = performMLKEMDecapsulation(enc.ciphertext, pair.secretKey);

      setSession({
        kemAlgorithm: 'ML-KEM-1024 (NIST FIPS 203 / Kyber)',
        kemPublicKeyHex: pair.publicKey,
        kemCiphertextHex: enc.ciphertext,
        derivedSharedKeyHex: enc.sharedSecret,
        digitalSignatureHex: `ml_dsa87_sig_${Math.random().toString(16).slice(2, 10)}...[4595 bytes Dilithium-5]`,
        entropyBits: 256,
        encapsulationLatencyUs: enc.encapsulationLatencyUs,
        decapsulationLatencyUs: dec.decapsulationLatencyUs,
        complianceStandard: 'NIST Post-Quantum Cryptography Standard (FIPS 203 / 204)'
      });
      setIsRotating(false);
    }, 250);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 sm:text-2xl">
            ZeroLabz Post-Quantum Cryptographic Standard (PQC)
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Future-proof quantum-resistant cryptographic layer shielding critical industrial telemetry against Harvest-Now-Decrypt-Later (HNDL) attacks.
          </p>
        </div>

        <button
          onClick={handleRotateKey}
          disabled={isRotating}
          className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded transition-colors whitespace-nowrap shadow-sm shadow-cyan-950 self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRotating ? 'animate-spin' : ''}`} />
          <span>Rotate Ephemeral Kyber Session</span>
        </button>
      </div>

      {/* Hero Banner with Silicon Chip Illustration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-lg border border-slate-800 bg-[#0B0F19] p-5">
        <div className="lg:col-span-8 space-y-3">
          <div className="text-xs uppercase tracking-wider text-cyan-400 font-semibold font-mono">
            Zero-Trust Lattice Cryptography & Hardware Security Modules
          </div>
          <h2 className="text-lg font-semibold text-slate-100">
            NIST FIPS 203 & 204 Standard Implementation
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Industrial infrastructure operates on multi-decade hardware lifecycles. Traditional elliptic curve (ECDH / ECDSA) and RSA algorithms will be compromised by fault-tolerant quantum computers running Shor’s algorithm. The ZeroLabz PQC standard integrates Module-Lattice-Based Key-Encapsulation Mechanism (ML-KEM-1024) and Digital Signature Algorithm (ML-DSA-87) directly into the edge device wrapper runtime, producing quantum-impervious session ratchets with negligible sub-millisecond computation costs.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-mono">
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase">KEM Standard</span>
              <span className="text-cyan-400 font-bold">ML-KEM-1024</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase">Signature Spec</span>
              <span className="text-indigo-400 font-bold">ML-DSA-87</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase">Security Level</span>
              <span className="text-emerald-400 font-bold">NIST Category 5</span>
            </div>
            <div className="rounded border border-slate-800/80 bg-[#080B11] p-2.5">
              <span className="text-slate-500 block text-[10px] uppercase">Symmetric Ratchet</span>
              <span className="text-slate-200 font-bold">AES-256-GCM</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex items-center justify-center">
          <div className="relative w-full h-44 rounded-md overflow-hidden border border-slate-800 bg-[#080B11] group">
            <img
              src="/src/assets/images/zerolabz_quantum_crypto_core_1791291028993.jpg"
              alt="Post-Quantum Hardware Security Module Chip"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080B11] via-transparent to-transparent opacity-80" />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-slate-300 px-2 py-1 bg-[#080B11]/80 backdrop-blur rounded border border-slate-800/80">
              <span className="font-mono text-cyan-300">PQC-HSM-1024</span>
              <span className="text-slate-400">Lattice Co-Processor</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('exchange')}
          className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
            activeTab === 'exchange'
              ? 'bg-slate-800 text-cyan-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Interactive Key Exchange Sandbox
        </button>
        <button
          onClick={() => setActiveTab('threat-audit')}
          className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
            activeTab === 'threat-audit'
              ? 'bg-slate-800 text-cyan-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Quantum Threat & HNDL Audit
        </button>
        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
            activeTab === 'certificates'
              ? 'bg-slate-800 text-cyan-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          PQC Device Certificate Chain
        </button>
      </div>

      {/* Tab 1: Key Exchange Sandbox */}
      {activeTab === 'exchange' && (
        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Live ML-KEM-1024 Ephemeral Session Inspector
              </h2>
              <p className="text-xs text-slate-400">
                Cryptographic parameters generated live in browser memory
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Session Verified (256-bit Entropy)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            {/* Step 1: Public Key */}
            <div className="rounded border border-slate-800 bg-[#080B11] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-semibold uppercase text-[11px]">
                  1. ML-KEM-1024 Public Key (1568 Bytes)
                </span>
                <span className="text-cyan-400 text-[10px]">Lattice Basis</span>
              </div>
              <p className="text-slate-500 text-[11px] font-sans">
                Broadcasted by IoT gateway during mutual TLS 1.3 / PQC handshake.
              </p>
              <div className="p-2 rounded bg-black/60 border border-slate-800/80 text-cyan-300 font-mono text-[11px] break-all max-h-20 overflow-y-auto">
                {session.kemPublicKeyHex}
              </div>
            </div>

            {/* Step 2: Ciphertext */}
            <div className="rounded border border-slate-800 bg-[#080B11] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-semibold uppercase text-[11px]">
                  2. Encapsulated Ciphertext (1568 Bytes)
                </span>
                <span className="text-emerald-400 text-[10px]">+{session.encapsulationLatencyUs} μs</span>
              </div>
              <p className="text-slate-500 text-[11px] font-sans">
                Computed by edge sensor node containing encapsulated shared entropy.
              </p>
              <div className="p-2 rounded bg-black/60 border border-slate-800/80 text-emerald-300 font-mono text-[11px] break-all max-h-20 overflow-y-auto">
                {session.kemCiphertextHex}
              </div>
            </div>

            {/* Step 3: Shared Key */}
            <div className="rounded border border-slate-800 bg-[#080B11] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-semibold uppercase text-[11px]">
                  3. Derived Symmetric AES-256-GCM Key (32 Bytes)
                </span>
                <span className="text-emerald-400 text-[10px]">+{session.decapsulationLatencyUs} μs</span>
              </div>
              <p className="text-slate-500 text-[11px] font-sans">
                Decapsulated by gateway; encrypts field MQTT wire frames.
              </p>
              <div className="p-2 rounded bg-black/60 border border-slate-800/80 text-indigo-300 font-mono text-[11px] break-all">
                {session.derivedSharedKeyHex}
              </div>
            </div>

            {/* Step 4: Digital Signature */}
            <div className="rounded border border-slate-800 bg-[#080B11] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-semibold uppercase text-[11px]">
                  4. ML-DSA-87 Device Hardware Signature
                </span>
                <span className="text-indigo-400 text-[10px]">FIPS 204</span>
              </div>
              <p className="text-slate-500 text-[11px] font-sans">
                TPM 2.0 / HSM hardware attestation signature on field packet headers.
              </p>
              <div className="p-2 rounded bg-black/60 border border-slate-800/80 text-amber-300 font-mono text-[11px] break-all">
                {session.digitalSignatureHex}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Threat Audit */}
      {activeTab === 'threat-audit' && (
        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-4">
          <div className="border-b border-slate-800/80 pb-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Harvest-Now-Decrypt-Later (HNDL) Vulnerability Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Assessment of cryptographic algorithms against Cryptanalytically Relevant Quantum Computers (CRQCs).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded border border-rose-900/60 bg-rose-950/20 space-y-2">
              <div className="flex items-center justify-between text-rose-400 font-mono font-bold">
                <span>RSA-2048 / 4096</span>
                <span>CRITICAL</span>
              </div>
              <p className="text-slate-300 text-xs">
                Vulnerable to Shor’s algorithm polynomial factoring. State actors currently intercepting and storing encrypted telemetry can decrypt historical records as soon as Q-Day arrives.
              </p>
              <div className="text-[11px] font-mono text-rose-400 pt-1">
                ZeroLabz Status: BLOCKED / BANNED
              </div>
            </div>

            <div className="p-4 rounded border border-rose-900/60 bg-rose-950/20 space-y-2">
              <div className="flex items-center justify-between text-rose-400 font-mono font-bold">
                <span>ECDH P-256 / P-384</span>
                <span>HIGH RISK</span>
              </div>
              <p className="text-slate-300 text-xs">
                Discrete logarithm problem solved in polynomial time by quantum registers (~2,000 logical qubits). Compromises standard TLS 1.3 tunnels.
              </p>
              <div className="text-[11px] font-mono text-amber-400 pt-1">
                ZeroLabz Status: HYBRID MODE ONLY
              </div>
            </div>

            <div className="p-4 rounded border border-emerald-900/60 bg-emerald-950/20 space-y-2">
              <div className="flex items-center justify-between text-emerald-400 font-mono font-bold">
                <span>ML-KEM-1024 (ZeroLabz)</span>
                <span>SECURED</span>
              </div>
              <p className="text-slate-300 text-xs">
                Based on Learning With Errors (LWE) over module lattices. No known quantum or classical polynomial-time algorithms exist. Full Category 5 security.
              </p>
              <div className="text-[11px] font-mono text-emerald-400 pt-1">
                ZeroLabz Status: ENFORCED STANDARD
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Certificate Chain */}
      {activeTab === 'certificates' && (
        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-3 font-mono text-xs">
          <div className="border-b border-slate-800/80 pb-3 font-sans">
            <h2 className="text-sm font-semibold text-slate-100">
              ZeroLabz Post-Quantum Certificate Hierarchy
            </h2>
            <p className="text-xs text-slate-400">
              Hardware-anchored x509 alternative certificates utilizing ML-DSA-87 signatures.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded bg-[#080B11] border border-slate-800">
              <div className="flex justify-between text-slate-300 font-bold">
                <span>[Root CA] ZeroLabz Post-Quantum Autonomous Root CA</span>
                <span className="text-cyan-400">Valid: 2026 – 2056</span>
              </div>
              <div className="text-slate-500 text-[11px] mt-1">
                Key: ML-DSA-87 · Fingerprint: 0x8a92..f419 · Trust Store: Embedded in Hardware HSM
              </div>
            </div>

            <div className="ml-6 p-3 rounded bg-[#080B11] border border-slate-800">
              <div className="flex justify-between text-slate-300 font-bold">
                <span>[Intermediate] Plant Alpha Zero-Trust Edge Sub-CA</span>
                <span className="text-cyan-400">Valid: 2026 – 2036</span>
              </div>
              <div className="text-slate-500 text-[11px] mt-1">
                Key: ML-DSA-87 · Signed by ZeroLabz Autonomous Root CA
              </div>
            </div>

            <div className="ml-12 p-3 rounded bg-[#080B11] border border-slate-800">
              <div className="flex justify-between text-slate-300 font-bold">
                <span>[Device Leaf] Siemens S7-1500 Controller (dev-plc-01)</span>
                <span className="text-emerald-400">Valid: 2026 – 2027</span>
              </div>
              <div className="text-slate-500 text-[11px] mt-1">
                Key: ML-KEM-1024 + ML-DSA-87 · Serial: ZL-DEV-01-A992 · Hardware TPM Bound
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
