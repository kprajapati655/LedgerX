import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import type { TrialBalanceService } from '../trial-balance/trial-balance.service';
import { ScheduleIiiService } from './schedule-iii.service';

describe('ScheduleIiiService', () => {
  it('throws NotFoundException when entity is outside organisation', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => null },
    } as unknown as PrismaService;
    const service = new ScheduleIiiService(mockPrisma, {} as TrialBalanceService);

    await expect(service.getProfile('org-1', 'ent-other')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('generates Division II statements for Ind AS entity by default', async () => {
    const mockPrisma = {
      entity: {
        findFirst: async () => ({
          id: 'ent-1',
          organisationId: 'org-1',
          accountingFramework: 'IND_AS',
        }),
      },
      entityComplianceProfile: { findUnique: async () => null },
      accountMapping: { findMany: async () => [] },
      disclosureNote: { findMany: async () => [] },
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

    const service = new ScheduleIiiService(mockPrisma, mockTb);
    const pkg = await service.generateStatements('org-1', 'ent-1');

    expect(pkg.division).toBe('DIVISION_II');
    expect(pkg.isCompliant).toBe(true);
  });
});
