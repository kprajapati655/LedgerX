import { describe, expect, it, vi } from 'vitest';
import { GENESIS_AUDIT_HASH, computeAuditLogHash } from '@ledgerx/reporting-core';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  it('creates an engagement with materiality and appends a chained audit log', async () => {
    const auditCreate = vi.fn().mockResolvedValue({ id: 'log-1' });
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      auditLog: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: auditCreate,
      },
      auditEngagement: {
        create: vi.fn().mockResolvedValue({
          id: 'eng-1',
          entityId: 'ent-1',
          title: 'FY26 Statutory Audit',
          scopeSummary: 'Full statutory audit',
          materialityBenchmark: 'REVENUE',
          benchmarkAmountMinor: BigInt(10_000_000),
          overallMaterialityMinor: BigInt(100_000),
          performanceMaterialityMinor: BigInt(75_000),
          clearlyTrivialMinor: BigInt(5_000),
          status: 'PLANNING',
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        }),
      },
    } as never;

    const service = new AuditService(prisma);
    const created = await service.createEngagement('org-1', 'ent-1', 'user-1', {
      title: 'FY26 Statutory Audit',
      scopeSummary: 'Full statutory audit',
      materialityBenchmark: 'REVENUE',
      benchmarkAmountMinor: 10_000_000,
    });

    expect(created.overallMaterialityMinor).toBe(100_000);
    expect(auditCreate).toHaveBeenCalledTimes(1);
    const logData = auditCreate.mock.calls[0]?.[0]?.data;
    expect(logData.sequenceNumber).toBe(1);
    expect(logData.previousHash).toBe(GENESIS_AUDIT_HASH);
    expect(typeof logData.entryHash).toBe('string');
    expect(logData.entryHash).toHaveLength(64);
  });

  it('verifies tamper-evident audit log chain and flags tampered records', async () => {
    const createdAt = new Date('2026-12-01T01:00:00.000Z');
    const validHash = computeAuditLogHash({
      sequenceNumber: 1,
      previousHash: GENESIS_AUDIT_HASH,
      organisationId: 'org-1',
      userId: 'user-1',
      action: 'AUDIT_ENGAGEMENT_CREATED',
      resourceType: 'AuditEngagement',
      resourceId: 'eng-1',
      metadata: { title: 'FY26 Audit' },
      createdAtIso: createdAt.toISOString(),
    });

    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      auditLog: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'log-1',
            sequenceNumber: 1,
            previousHash: GENESIS_AUDIT_HASH,
            organisationId: 'org-1',
            userId: 'user-1',
            action: 'AUDIT_ENGAGEMENT_CREATED',
            resourceType: 'AuditEngagement',
            resourceId: 'eng-1',
            metadata: { title: 'Tampered Title' },
            entryHash: validHash,
            createdAt,
          },
        ]),
      },
    } as never;

    const service = new AuditService(prisma);
    const res = await service.verifyTamperEvidentLogs('org-1', 'ent-1');
    expect(res.isValid).toBe(false);
    expect(res.brokenAtLogId).toBe('log-1');
  });
});
