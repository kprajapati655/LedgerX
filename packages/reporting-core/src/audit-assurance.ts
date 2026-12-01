export type MaterialityBenchmark =
  | 'REVENUE'
  | 'TOTAL_ASSETS'
  | 'PROFIT_BEFORE_TAX'
  | 'EQUITY';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type AuditApproach = 'COMBINED' | 'SUBSTANTIVE';
export type SamplingMethod = 'MONETARY_UNIT' | 'STRATIFIED' | 'RANDOM';
export type AuditOpinionType =
  | 'UNMODIFIED'
  | 'QUALIFIED'
  | 'ADVERSE'
  | 'DISCLAIMER';

export interface MaterialityInput {
  benchmark: MaterialityBenchmark;
  benchmarkAmountMinor: number;
  percentageBps?: number; // e.g., 100 = 1.00%, 500 = 5.00%
  performanceRatioPct?: number; // e.g., 75 = 75% of overall
  trivialRatioPct?: number; // e.g., 5 = 5% of overall
}

export interface MaterialityResult {
  benchmark: MaterialityBenchmark;
  benchmarkAmountMinor: number;
  percentageBps: number;
  overallMaterialityMinor: number;
  performanceMaterialityMinor: number;
  clearlyTrivialMinor: number;
}

const DEFAULT_BENCHMARK_BPS: Record<MaterialityBenchmark, number> = {
  REVENUE: 100, // 1.0%
  TOTAL_ASSETS: 100, // 1.0%
  PROFIT_BEFORE_TAX: 500, // 5.0%
  EQUITY: 200, // 2.0%
};

export function computeMateriality(input: MaterialityInput): MaterialityResult {
  const percentageBps =
    input.percentageBps ?? DEFAULT_BENCHMARK_BPS[input.benchmark];
  const performanceRatioPct = input.performanceRatioPct ?? 75;
  const trivialRatioPct = input.trivialRatioPct ?? 5;

  const base = Math.max(0, Math.round(input.benchmarkAmountMinor));
  const overallMaterialityMinor = Math.round((base * percentageBps) / 10000);
  const performanceMaterialityMinor = Math.round(
    (overallMaterialityMinor * performanceRatioPct) / 100,
  );
  const clearlyTrivialMinor = Math.round(
    (overallMaterialityMinor * trivialRatioPct) / 100,
  );

  return {
    benchmark: input.benchmark,
    benchmarkAmountMinor: base,
    percentageBps,
    overallMaterialityMinor,
    performanceMaterialityMinor,
    clearlyTrivialMinor,
  };
}

export interface RiskEvaluationInput {
  inherentRisk: RiskLevel;
  controlRisk: RiskLevel;
}

export interface RiskEvaluationResult {
  inherentRisk: RiskLevel;
  controlRisk: RiskLevel;
  detectionRisk: RiskLevel;
  auditApproach: AuditApproach;
}

export function evaluateRiskAssessment(
  input: RiskEvaluationInput,
): RiskEvaluationResult {
  const scoreMap: Record<RiskLevel, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };
  const combined = scoreMap[input.inherentRisk] + scoreMap[input.controlRisk];

  let detectionRisk: RiskLevel = 'MEDIUM';
  if (combined >= 5) {
    detectionRisk = 'LOW';
  } else if (combined <= 2) {
    detectionRisk = 'HIGH';
  }

  const auditApproach: AuditApproach =
    input.controlRisk === 'HIGH' ? 'SUBSTANTIVE' : 'COMBINED';

  return {
    inherentRisk: input.inherentRisk,
    controlRisk: input.controlRisk,
    detectionRisk,
    auditApproach,
  };
}

export interface SamplingInput {
  populationCount: number;
  populationValueMinor: number;
  overallMaterialityMinor: number;
  riskLevel: RiskLevel;
  method: SamplingMethod;
}

export interface SamplingResult {
  method: SamplingMethod;
  recommendedSampleSize: number;
  samplingIntervalMinor: number | null;
  coveragePercentage: number;
}

export function computeSampleSize(input: SamplingInput): SamplingResult {
  const count = Math.max(0, Math.round(input.populationCount));
  if (count === 0) {
    return {
      method: input.method,
      recommendedSampleSize: 0,
      samplingIntervalMinor: null,
      coveragePercentage: 0,
    };
  }

  const confidenceFactor: Record<RiskLevel, number> = {
    LOW: 1.0,
    MEDIUM: 1.6,
    HIGH: 2.3,
  };

  let recommended = 1;
  let samplingIntervalMinor: number | null = null;

  if (input.method === 'MONETARY_UNIT') {
    const tol = Math.max(1, Math.round(input.overallMaterialityMinor));
    const interval = Math.max(
      1,
      Math.round(tol / confidenceFactor[input.riskLevel]),
    );
    samplingIntervalMinor = interval;
    const raw = Math.ceil(Math.max(0, input.populationValueMinor) / interval);
    recommended = Math.min(count, Math.max(1, raw));
  } else if (input.method === 'STRATIFIED') {
    const basePct =
      input.riskLevel === 'HIGH' ? 0.3 : input.riskLevel === 'MEDIUM' ? 0.2 : 0.1;
    recommended = Math.min(count, Math.max(1, Math.ceil(count * basePct)));
  } else {
    const base =
      input.riskLevel === 'HIGH' ? 25 : input.riskLevel === 'MEDIUM' ? 15 : 10;
    recommended = Math.min(count, base);
  }

  const coveragePercentage = Number(((recommended / count) * 100).toFixed(2));

  return {
    method: input.method,
    recommendedSampleSize: recommended,
    samplingIntervalMinor,
    coveragePercentage,
  };
}

export interface OpinionEvaluationInput {
  overallMaterialityMinor: number;
  totalUnadjustedExceptionsMinor: number;
  pervasive: boolean;
  scopeLimitation: boolean;
}

export interface OpinionEvaluationResult {
  opinionType: AuditOpinionType;
  isMaterial: boolean;
  rationale: string;
}

export function evaluateAuditOpinion(
  input: OpinionEvaluationInput,
): OpinionEvaluationResult {
  const isMaterial =
    input.totalUnadjustedExceptionsMinor > input.overallMaterialityMinor;

  if (input.scopeLimitation) {
    return {
      opinionType: input.pervasive ? 'DISCLAIMER' : 'QUALIFIED',
      isMaterial: true,
      rationale: input.pervasive
        ? 'Inability to obtain sufficient appropriate audit evidence with pervasive possible effects.'
        : 'Scope limitation with material but non-pervasive possible effects.',
    };
  }

  if (isMaterial) {
    return {
      opinionType: input.pervasive ? 'ADVERSE' : 'QUALIFIED',
      isMaterial: true,
      rationale: input.pervasive
        ? 'Unadjusted misstatements exceed materiality and are pervasive across the financial statements.'
        : 'Unadjusted misstatements exceed overall materiality but are not pervasive.',
    };
  }

  return {
    opinionType: 'UNMODIFIED',
    isMaterial: false,
    rationale:
      'Sufficient appropriate audit evidence obtained; unadjusted exceptions are below materiality.',
  };
}

// Pure-TS SHA-256 for browser + Node parity without node:crypto bundler issues
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const bitLen = bytes.length * 8;
  const withOne = bytes.length + 1;
  const padLen = (64 - ((withOne + 8) % 64)) % 64;
  const totalLen = withOne + padLen + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const high = Math.floor(bitLen / 0x100000000);
  const low = bitLen >>> 0;
  view.setUint32(totalLen - 8, high, false);
  view.setUint32(totalLen - 4, low, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const w15 = w[i - 15] ?? 0;
      const w2 = w[i - 2] ?? 0;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      w[i] = ((w[i - 16] ?? 0) + s0 + (w[i - 7] ?? 0) + s1) >>> 0;
    }

    let a = h[0] ?? 0;
    let b = h[1] ?? 0;
    let c = h[2] ?? 0;
    let d = h[3] ?? 0;
    let e = h[4] ?? 0;
    let f = h[5] ?? 0;
    let g = h[6] ?? 0;
    let hh = h[7] ?? 0;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + (SHA256_K[i] ?? 0) + (w[i] ?? 0)) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = ((h[0] ?? 0) + a) >>> 0;
    h[1] = ((h[1] ?? 0) + b) >>> 0;
    h[2] = ((h[2] ?? 0) + c) >>> 0;
    h[3] = ((h[3] ?? 0) + d) >>> 0;
    h[4] = ((h[4] ?? 0) + e) >>> 0;
    h[5] = ((h[5] ?? 0) + f) >>> 0;
    h[6] = ((h[6] ?? 0) + g) >>> 0;
    h[7] = ((h[7] ?? 0) + hh) >>> 0;
  }

  return Array.from(h)
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

export function canonicalizeJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalizeJson(obj[k])}`).join(',')}}`;
}

export interface AuditHashPayload {
  sequenceNumber: number;
  previousHash: string;
  organisationId: string | null;
  userId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata: unknown;
  createdAtIso: string;
}

export const GENESIS_AUDIT_HASH = '0'.repeat(64);

export function computeAuditLogHash(payload: AuditHashPayload): string {
  const canonical = canonicalizeJson({
    sequenceNumber: payload.sequenceNumber,
    previousHash: payload.previousHash,
    organisationId: payload.organisationId ?? null,
    userId: payload.userId ?? null,
    action: payload.action,
    resourceType: payload.resourceType,
    resourceId: payload.resourceId,
    metadata: payload.metadata ?? null,
    createdAtIso: payload.createdAtIso,
  });
  return sha256Hex(canonical);
}

export interface ChainedAuditLogRecord extends AuditHashPayload {
  id: string;
  entryHash: string | null;
}

export interface AuditChainVerificationResult {
  isValid: boolean;
  checkedCount: number;
  legacyUnchainedCount: number;
  brokenAtLogId: string | null;
  reason: string | null;
}

export function verifyAuditLogChain(
  logs: ChainedAuditLogRecord[],
): AuditChainVerificationResult {
  const chained = logs
    .filter((l) => l.entryHash !== null)
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  const legacyUnchainedCount = logs.length - chained.length;

  let expectedPrev = GENESIS_AUDIT_HASH;
  for (const entry of chained) {
    if (entry.previousHash !== expectedPrev) {
      return {
        isValid: false,
        checkedCount: chained.length,
        legacyUnchainedCount,
        brokenAtLogId: entry.id,
        reason: `Broken previousHash link at sequence ${entry.sequenceNumber}`,
      };
    }
    const recomputed = computeAuditLogHash(entry);
    if (recomputed !== entry.entryHash) {
      return {
        isValid: false,
        checkedCount: chained.length,
        legacyUnchainedCount,
        brokenAtLogId: entry.id,
        reason: `Payload hash mismatch at sequence ${entry.sequenceNumber}`,
      };
    }
    expectedPrev = entry.entryHash;
  }

  return {
    isValid: true,
    checkedCount: chained.length,
    legacyUnchainedCount,
    brokenAtLogId: null,
    reason: null,
  };
}
