import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import type { TrialBalanceService } from '../trial-balance/trial-balance.service';
import { FinancialStatementsService } from './financial-statements.service';

describe('FinancialStatementsService', () => {
  it('throws NotFoundException when entity does not belong to organisation', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => null },
    } as unknown as PrismaService;
    const mockTb = {} as TrialBalanceService;

    const service = new FinancialStatementsService(mockPrisma, mockTb);

    await expect(
      service.getStudioPackage('org-1', 'ent-other'),
    ).rejects.toThrow(NotFoundException);
  });

  it('builds balanced studio package from TrialBalanceService output', async () => {
    const mockPrisma = {
      entity: { findFirst: async () => ({ id: 'ent-1', organisationId: 'org-1' }) },
      accountMapping: { findMany: async () => [] },
      disclosureNote: { findMany: async () => [] },
    } as unknown as PrismaService;

    const mockTb = {
      getTrialBalance: async () => ({
        lines: [
          {
            accountId: 'a-1',
            code: '1100',
            name: 'Cash and Bank',
            type: 'ASSET',
            openingDebitMinor: 100000,
            openingCreditMinor: 0,
            periodDebitMinor: 0,
            periodCreditMinor: 0,
            closingDebitMinor: 100000,
            closingCreditMinor: 0,
          },
          {
            accountId: 'a-2',
            code: '3100',
            name: 'Share Capital',
            type: 'EQUITY',
            openingDebitMinor: 0,
            openingCreditMinor: 100000,
            periodDebitMinor: 0,
            periodCreditMinor: 0,
            closingDebitMinor: 0,
            closingCreditMinor: 100000,
          },
        ],
        totalOpeningDebitMinor: 100000,
        totalOpeningCreditMinor: 100000,
        totalPeriodDebitMinor: 0,
        totalPeriodCreditMinor: 0,
        totalClosingDebitMinor: 100000,
        totalClosingCreditMinor: 100000,
        differenceMinor: 0,
        isBalanced: true,
      }),
    } as unknown as TrialBalanceService;

    const service = new FinancialStatementsService(mockPrisma, mockTb);
    const pkg = await service.getStudioPackage('org-1', 'ent-1');

    expect(pkg.balanceSheet.isBalanced).toBe(true);
    expect(pkg.balanceSheet.totalAssetsMinor).toBe(100000);
    expect(pkg.changesInEquity.isReconciled).toBe(true);
  });
});
