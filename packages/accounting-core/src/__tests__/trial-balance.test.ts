import { describe, expect, it } from 'vitest';
import { computeTrialBalance } from '../index.js';

describe('accounting-core: trial balance', () => {
  it('computes balanced trial balance totals across multiple accounts', () => {
    const tb = computeTrialBalance([
      {
        accountId: 'a-cash',
        code: '1010',
        name: 'Cash at Bank',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 500000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 200000,
        periodCreditMinor: 50000,
      },
      {
        accountId: 'a-cap',
        code: '3010',
        name: 'Share Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 500000,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-rev',
        code: '4010',
        name: 'Service Revenue',
        type: 'INCOME',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 200000,
      },
      {
        accountId: 'a-exp',
        code: '5010',
        name: 'Office Rent',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 50000,
        periodCreditMinor: 0,
      },
    ]);

    expect(tb.isBalanced).toBe(true);
    expect(tb.differenceMinor).toBe(0);
    expect(tb.totalClosingDebitMinor).toBe(700000);
    expect(tb.totalClosingCreditMinor).toBe(700000);
    expect(tb.lines).toHaveLength(4);
  });
});
