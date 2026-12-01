import { describe, expect, it, vi } from 'vitest';
import { ConsolidationService } from './consolidation.service';

describe('ConsolidationService', () => {
  it('consolidates multi-currency entities with FX translation and intercompany elimination', async () => {
    const prisma = {
      consolidationGroup: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'grp-1',
          organisationId: 'org-1',
          name: 'Global Group',
          reportingCurrency: 'INR',
          reportingFramework: 'IFRS',
          locale: 'en-IN',
          members: [
            {
              entityId: 'ent-us',
              ownershipPctBps: 10000,
              consolidationMethod: 'FULL',
              entity: {
                id: 'ent-us',
                name: 'US Sub',
                accountingFramework: 'US_GAAP',
                legalJurisdiction: 'US',
                baseCurrency: 'USD',
                _count: { branches: 2 },
              },
            },
          ],
          intercompanyTransactions: [
            {
              eliminationType: 'INTERCOMPANY_REVENUE_EXPENSE',
              amountMinor: BigInt(1_000),
              currency: 'USD',
              eliminated: true,
            },
          ],
        }),
      },
      fxRate: {
        findMany: vi.fn().mockResolvedValue([
          {
            fromCurrency: 'USD',
            toCurrency: 'INR',
            closingRate: 85,
            averageRate: 84,
          },
        ]),
      },
      ledgerEntry: {
        findMany: vi.fn().mockResolvedValue([
          {
            debitMinor: BigInt(10_000),
            creditMinor: BigInt(0),
            account: { type: 'ASSET' },
          },
          {
            debitMinor: BigInt(0),
            creditMinor: BigInt(5_000),
            account: { type: 'INCOME' },
          },
        ]),
      },
    } as never;

    const service = new ConsolidationService(prisma);
    const report = await service.getConsolidatedReport('org-1', 'grp-1');

    expect(report.totalAssetsMinor).toBe(850_000);
    // 5,000 USD * 84 = 420,000 INR minus 1,000 USD * 85 (closing) = 85,000 INR elimination = 335,000 INR
    expect(report.totalRevenueMinor).toBe(335_000);
    expect(report.subsidiaries[0]?.accountingFramework).toBe('US_GAAP');
    expect(report.subsidiaries[0]?.legalJurisdiction).toBe('US');
  });
});
