import { describe, expect, it } from 'vitest';
import { computeTrialBalance } from '@ledgerx/accounting-core';
import { buildFinancialStatementPackage } from '../index.js';

describe('reporting-core: financial statement studio', () => {
  it('generates balanced Balance Sheet, P&L, Equity roll-forward, and Indirect Cash Flow', () => {
    const tb = computeTrialBalance([
      {
        accountId: 'a-cash',
        code: '1100',
        name: 'Cash and Bank',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 500000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 200000,
        periodCreditMinor: 50000,
      },
      {
        accountId: 'a-ppe',
        code: '1500',
        name: 'Office Equipment PPE',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 100000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 0,
        periodCreditMinor: 10000, // depreciation credit
      },
      {
        accountId: 'a-cap',
        code: '3100',
        name: 'Share Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 600000,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-rev',
        code: '4100',
        name: 'Operating Revenue',
        type: 'INCOME',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 200000,
      },
      {
        accountId: 'a-exp',
        code: '5100',
        name: 'Operating Expenses',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 50000,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-dep',
        code: '5200',
        name: 'Depreciation Expense',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 10000,
        periodCreditMinor: 0,
      },
    ]);

    const studio = buildFinancialStatementPackage(tb);

    // P&L: 200,000 revenue - (50,000 + 10,000) expenses = 140,000 profit
    expect(studio.profitAndLoss.totalRevenueMinor).toBe(200000);
    expect(studio.profitAndLoss.totalExpensesMinor).toBe(60000);
    expect(studio.profitAndLoss.profitForTheYearMinor).toBe(140000);

    // Balance Sheet: Cash 650,000 + PPE 90,000 = 740,000; Share Capital 600,000 + Profit 140,000 = 740,000
    expect(studio.balanceSheet.isBalanced).toBe(true);
    expect(studio.balanceSheet.totalAssetsMinor).toBe(740000);
    expect(studio.balanceSheet.totalEquityAndLiabilitiesMinor).toBe(740000);

    // Equity roll-forward: 600,000 + 140,000 = 740,000
    expect(studio.changesInEquity.isReconciled).toBe(true);
    expect(studio.changesInEquity.closingEquityMinor).toBe(740000);

    // Indirect Cash Flow: 140,000 profit + 10,000 depreciation = 150,000 operating; 500,000 + 150,000 = 650,000
    expect(studio.cashFlow.operatingCashFlowMinor).toBe(150000);
    expect(studio.cashFlow.openingCashMinor).toBe(500000);
    expect(studio.cashFlow.closingCashMinor).toBe(650000);
    expect(studio.cashFlow.isReconciled).toBe(true);
  });
});
