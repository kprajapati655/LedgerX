import { describe, expect, it } from 'vitest';
import {
  GENESIS_AUDIT_HASH,
  computeAuditLogHash,
  computeMateriality,
  computeSampleSize,
  evaluateAuditOpinion,
  evaluateRiskAssessment,
  verifyAuditLogChain,
} from '../audit-assurance.js';

describe('Audit & Assurance pure engine', () => {
  it('computes overall, performance, and trivial materiality from benchmarks', () => {
    const res = computeMateriality({
      benchmark: 'REVENUE',
      benchmarkAmountMinor: 10_000_000,
    });
    expect(res.overallMaterialityMinor).toBe(100_000);
    expect(res.performanceMaterialityMinor).toBe(75_000);
    expect(res.clearlyTrivialMinor).toBe(5_000);
  });

  it('derives detection risk and audit approach from inherent and control risk', () => {
    expect(
      evaluateRiskAssessment({ inherentRisk: 'HIGH', controlRisk: 'HIGH' }),
    ).toEqual({
      inherentRisk: 'HIGH',
      controlRisk: 'HIGH',
      detectionRisk: 'LOW',
      auditApproach: 'SUBSTANTIVE',
    });

    expect(
      evaluateRiskAssessment({ inherentRisk: 'LOW', controlRisk: 'LOW' }),
    ).toEqual({
      inherentRisk: 'LOW',
      controlRisk: 'LOW',
      detectionRisk: 'HIGH',
      auditApproach: 'COMBINED',
    });
  });

  it('computes monetary unit sample sizes and evaluates audit opinions', () => {
    const sample = computeSampleSize({
      populationCount: 200,
      populationValueMinor: 5_000_000,
      overallMaterialityMinor: 100_000,
      riskLevel: 'HIGH',
      method: 'MONETARY_UNIT',
    });
    expect(sample.recommendedSampleSize).toBeGreaterThan(0);
    expect(sample.samplingIntervalMinor).toBeGreaterThan(0);

    expect(
      evaluateAuditOpinion({
        overallMaterialityMinor: 100_000,
        totalUnadjustedExceptionsMinor: 150_000,
        pervasive: true,
        scopeLimitation: false,
      }).opinionType,
    ).toBe('ADVERSE');
  });

  it('verifies tamper-evident audit log hash chain and detects tampering', () => {
    const firstPayload = {
      id: 'log-1',
      sequenceNumber: 1,
      previousHash: GENESIS_AUDIT_HASH,
      organisationId: 'org-1',
      userId: 'user-1',
      action: 'AUDIT_PLAN_CREATED',
      resourceType: 'AuditEngagement',
      resourceId: 'eng-1',
      metadata: { year: 2026 },
      createdAtIso: '2026-12-01T00:00:00.000Z',
    };
    const firstHash = computeAuditLogHash(firstPayload);

    const secondPayload = {
      id: 'log-2',
      sequenceNumber: 2,
      previousHash: firstHash,
      organisationId: 'org-1',
      userId: 'user-1',
      action: 'OBSERVATION_LOGGED',
      resourceType: 'AuditObservation',
      resourceId: 'obs-1',
      metadata: { amount: 5000 },
      createdAtIso: '2026-12-01T00:05:00.000Z',
    };
    const secondHash = computeAuditLogHash(secondPayload);

    const validResult = verifyAuditLogChain([
      { ...firstPayload, entryHash: firstHash },
      { ...secondPayload, entryHash: secondHash },
    ]);
    expect(validResult.isValid).toBe(true);
    expect(validResult.checkedCount).toBe(2);

    const tamperedResult = verifyAuditLogChain([
      { ...firstPayload, entryHash: firstHash },
      {
        ...secondPayload,
        metadata: { amount: 999999 },
        entryHash: secondHash,
      },
    ]);
    expect(tamperedResult.isValid).toBe(false);
    expect(tamperedResult.brokenAtLogId).toBe('log-2');
  });
});
