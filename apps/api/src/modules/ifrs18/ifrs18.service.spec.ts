import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import type { TrialBalanceService } from '../trial-balance/trial-balance.service';
import { Ifrs18Service } from './ifrs18.service';

describe('Ifrs18Service', () => {
  it('throws NotFoundException when entity is outside organisation', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => null },
    } as unknown as PrismaService;
    const service = new Ifrs18Service(mockPrisma, {} as TrialBalanceService);

    await expect(service.getConfig('org-1', 'ent-other')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('evaluates early application status when generating statement', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }) },
      ifrs18EntityConfig: {
        findUnique: async () => ({ earlyApplication: true, transitionNotes: '' }),
      },
      ifrs18AccountClassification: { findMany: async () => [] },
      ifrs18Mpm: { findMany: async () => [] },
    } as unknown as PrismaService;

    const mockTb = {
      getTrialBalance: async () => ({
        lines: [],
        totalOpeningDebitMinor: 0,
        totalOpeningCreditMinor: 0,
        totalPeriodDebitMinor: 0,
        totalPeriodCreditMinor: 0,
        totalClosingDebitMinor: 0,
        totalClosingCreditMinor: 0,
        differenceMinor: 0,
        isBalanced: true,
      }),
    } as unknown as TrialBalanceService;

    const service = new Ifrs18Service(mockPrisma, mockTb);
    const pkg = await service.generateStatement('org-1', 'ent-1', '2026-04-01');

    expect(pkg.applicability.status).toBe('EARLY_APPLICATION');
    expect(pkg.applicability.effectiveDate).toBe('2027-01-01');
  });
});
