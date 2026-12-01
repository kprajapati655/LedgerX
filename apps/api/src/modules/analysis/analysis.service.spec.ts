import { describe, expect, it, vi } from 'vitest';
import { AnalysisService } from './analysis.service';

describe('AnalysisService', () => {
  it('derives live ratios with formulas and source figures from entity ledger entries', async () => {
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      ledgerEntry: {
        findMany: vi.fn().mockResolvedValue([
          {
            debitMinor: BigInt(0),
            creditMinor: BigInt(500_000),
            account: { type: 'INCOME', name: 'Sales Revenue', subType: null },
          },
          {
            debitMinor: BigInt(300_000),
            creditMinor: BigInt(0),
            account: { type: 'EXPENSE', name: 'COGS', subType: null },
          },
          {
            debitMinor: BigInt(400_000),
            creditMinor: BigInt(0),
            account: { type: 'ASSET', name: 'Cash & Bank', subType: 'CURRENT' },
          },
          {
            debitMinor: BigInt(0),
            creditMinor: BigInt(200_000),
            account: {
              type: 'LIABILITY',
              name: 'Trade Payables',
              subType: 'CURRENT',
            },
          },
        ]),
      },
    } as never;

    const service = new AnalysisService(prisma);
    const metrics = await service.getLiveRatioSuite('org-1', 'ent-1', 1000);
    const wc = metrics.find((m) => m.key === 'WORKING_CAPITAL');
    expect(wc?.value).toBe(200_000);
    expect(wc?.formula).toBe('Current Assets - Current Liabilities');
    expect(wc?.sourceFigures.currentAssetsMinor).toBe(400_000);
  });

  it('evaluates and persists capital budgeting project NPV and IRR', async () => {
    const prisma = {
      entity: { findFirst: vi.fn().mockResolvedValue({ id: 'ent-1' }) },
      capitalBudgetProject: {
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'cap-1',
          ...data,
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        })),
      },
      auditLog: { create: vi.fn().mockResolvedValue({ id: 'log-1' }) },
    } as never;

    const service = new AnalysisService(prisma);
    const res = await service.createCapitalProject('org-1', 'ent-1', 'user-1', {
      projectName: 'Plant Expansion',
      discountRateBps: 1000,
      initialOutlayMinor: 100_000,
      cashFlowsMinor: [60_000, 60_000, 60_000],
    });

    expect(res.npvMinor).toBeGreaterThan(40_000);
    expect(res.metrics.length).toBe(3);
  });
});
