import { describe, expect, it } from 'vitest';
import {
  buildConsolidatedGroupReport,
  formatLocalizedDate,
  translateAmountMinor,
} from '../consolidation.js';

describe('Multi-Entity Consolidation & Global Capabilities engine', () => {
  it('translates foreign currency and applies intercompany eliminations and NCI', () => {
    expect(translateAmountMinor(10_000, 84.5)).toBe(845_000);

    const report = buildConsolidatedGroupReport({
      reportingCurrency: 'INR',
      subsidiaries: [
        {
          entityId: 'ent-parent',
          entityName: 'India Parent Ltd',
          accountingFramework: 'IND_AS',
          legalJurisdiction: 'IN',
          baseCurrency: 'INR',
          branchCount: 2,
          ownershipPctBps: 10000,
          consolidationMethod: 'FULL',
          closingRate: 1,
          averageRate: 1,
          assetsMinor: 1_000_000,
          liabilitiesMinor: 400_000,
          equityMinor: 600_000,
          revenueMinor: 500_000,
          expensesMinor: 350_000,
        },
        {
          entityId: 'ent-sub',
          entityName: 'US Subsidiary Inc',
          accountingFramework: 'US_GAAP',
          legalJurisdiction: 'US',
          baseCurrency: 'USD',
          branchCount: 1,
          ownershipPctBps: 8000, // 80% owned -> 20% NCI
          consolidationMethod: 'FULL',
          closingRate: 85,
          averageRate: 84,
          assetsMinor: 10_000,
          liabilitiesMinor: 4_000,
          equityMinor: 6_000,
          revenueMinor: 5_000,
          expensesMinor: 3_000,
        },
      ],
      intercompany: [
        {
          eliminationType: 'INTERCOMPANY_REVENUE_EXPENSE',
          amountMinorInReportingCurrency: 100_000,
          eliminated: true,
        },
        {
          eliminationType: 'INTERCOMPANY_RECEIVABLE_PAYABLE',
          amountMinorInReportingCurrency: 50_000,
          eliminated: true,
        },
      ],
    });

    // Parent 1,000,000 + Sub (10,000 * 85 = 850,000) - 50,000 IC AR/AP = 1,800,000
    expect(report.totalAssetsMinor).toBe(1_800_000);
    // Parent 500,000 + Sub (5,000 * 84 = 420,000) - 100,000 IC Rev = 820,000
    expect(report.totalRevenueMinor).toBe(820_000);
    expect(report.totalNciMinor).toBeGreaterThan(0);
    expect(report.totalFctrMinor).toBe(2_000);
  });

  it('formats localized dates per global locale', () => {
    expect(formatLocalizedDate('2026-12-01', 'en-IN')).toBe('01/12/2026');
    expect(formatLocalizedDate('2026-12-01', 'en-US')).toBe('12/01/2026');
    expect(formatLocalizedDate('2026-12-01', 'de-DE')).toBe('01.12.2026');
    expect(formatLocalizedDate('2026-12-01', 'ja-JP')).toBe('2026/12/01');
  });
});
