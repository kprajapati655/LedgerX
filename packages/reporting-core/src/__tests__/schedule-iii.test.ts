import { describe, expect, it } from 'vitest';
import { computeTrialBalance } from '@ledgerx/accounting-core';
import {
  buildScheduleIIIStatementPackage,
  evaluateScheduleIIIAndCaroApplicability,
} from '../index.js';

describe('reporting-core: Schedule III & CARO 2020', () => {
  it('applies CARO 2020 to public companies and exempts eligible small private companies', () => {
    const publicRes = evaluateScheduleIIIAndCaroApplicability({
      companyType: 'PUBLIC',
      isIndAsApplicable: true,
      isNbfc: false,
      isSmallCompany: false,
      paidUpCapitalAndReservesMinor: 500_000_000,
      totalBorrowingsMinor: 0,
      turnoverMinor: 0,
    });
    expect(publicRes.recommendedDivision).toBe('DIVISION_II');
    expect(publicRes.caroApplicable).toBe(true);
    expect(publicRes.applicableClauses.length).toBeGreaterThan(10);

    const exemptPrivate = evaluateScheduleIIIAndCaroApplicability({
      companyType: 'PRIVATE',
      isIndAsApplicable: false,
      isNbfc: false,
      isSmallCompany: false,
      paidUpCapitalAndReservesMinor: 500_000_000, // ₹50L <= ₹1Cr
      totalBorrowingsMinor: 200_000_000, // ₹20L <= ₹1Cr
      turnoverMinor: 4_000_000_000, // ₹4Cr <= ₹10Cr
    });
    expect(exemptPrivate.recommendedDivision).toBe('DIVISION_I');
    expect(exemptPrivate.caroApplicable).toBe(false);

    const nbfcRes = evaluateScheduleIIIAndCaroApplicability({
      companyType: 'NBFC',
      isIndAsApplicable: true,
      isNbfc: true,
      isSmallCompany: false,
      paidUpCapitalAndReservesMinor: 2_000_000_000,
      totalBorrowingsMinor: 5_000_000_000,
      turnoverMinor: 15_000_000_000,
    });
    expect(nbfcRes.recommendedDivision).toBe('DIVISION_III');
    expect(nbfcRes.caroApplicable).toBe(true);
  });

  it('builds Division III NBFC Balance Sheet with Financial vs Non-Financial sections and comparatives', () => {
    const currentTb = computeTrialBalance([
      {
        accountId: 'a-cash',
        code: '1100',
        name: 'Cash and Bank',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 100000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 50000,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-cap',
        code: '3100',
        name: 'Share Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 100000,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 50000,
      },
    ]);

    const prevTb = computeTrialBalance([
      {
        accountId: 'a-cash',
        code: '1100',
        name: 'Cash and Bank',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 100000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 0,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-cap',
        code: '3100',
        name: 'Share Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 100000,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 0,
      },
    ]);

    const pkg = buildScheduleIIIStatementPackage({
      division: 'DIVISION_III',
      amendmentVersion: 'MCA-2021',
      profile: {
        companyType: 'NBFC',
        isIndAsApplicable: true,
        isNbfc: true,
        isSmallCompany: false,
        paidUpCapitalAndReservesMinor: 2_000_000_000,
        totalBorrowingsMinor: 0,
        turnoverMinor: 0,
      },
      currentTrialBalance: currentTb,
      comparativeTrialBalance: prevTb,
    });

    expect(pkg.isCompliant).toBe(true);
    expect(pkg.totalAssetsCurrentMinor).toBe(150000);
    expect(pkg.totalAssetsComparativeMinor).toBe(100000);
    expect(pkg.balanceSheetRows.some((r) => r.section === 'Financial Assets')).toBe(true);
  });
});
