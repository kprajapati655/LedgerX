import { describe, expect, it } from 'vitest';
import { computeTrialBalance } from '@ledgerx/accounting-core';
import {
  buildIfrs18Statement,
  evaluateIfrs18Applicability,
} from '../index.js';

describe('reporting-core: IFRS 18 engine', () => {
  it('tracks 1 January 2027 effective date and early application', () => {
    expect(
      evaluateIfrs18Applicability({
        periodStartDate: '2026-04-01',
        earlyApplication: false,
      }).status,
    ).toBe('IAS_1_APPLICABLE');

    expect(
      evaluateIfrs18Applicability({
        periodStartDate: '2026-04-01',
        earlyApplication: true,
      }).status,
    ).toBe('EARLY_APPLICATION');

    expect(
      evaluateIfrs18Applicability({
        periodStartDate: '2027-01-01',
        earlyApplication: false,
      }).status,
    ).toBe('MANDATORY');
  });

  it('computes 5 IFRS 18 categories, mandatory subtotals, and MPM reconciliation', () => {
    const tb = computeTrialBalance([
      {
        accountId: 'a-rev',
        code: '4100',
        name: 'Operating Revenue',
        type: 'INCOME',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 500000,
      },
      {
        accountId: 'a-opex',
        code: '5100',
        name: 'Operating Expenses',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 200000,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-inv-inc',
        code: '4200',
        name: 'Interest Income on Investments',
        type: 'INCOME',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'CREDIT',
        periodDebitMinor: 0,
        periodCreditMinor: 40000,
      },
      {
        accountId: 'a-fin-cost',
        code: '5300',
        name: 'Finance Cost on Borrowings',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 25000,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-tax',
        code: '5400',
        name: 'Income Tax Expense',
        type: 'EXPENSE',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 0,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 60000,
        periodCreditMinor: 0,
      },
    ]);

    const result = buildIfrs18Statement({
      trialBalance: tb,
      periodStartDate: '2027-01-01',
      earlyApplication: false,
      mpms: [
        {
          id: 'mpm-1',
          name: 'Adjusted Operating Profit',
          comparableSubtotal: 'OPERATING_PROFIT',
          adjustments: [
            {
              label: 'Restructuring charge add-back',
              amountMinor: 15000,
              taxEffectMinor: -3750,
              nciEffectMinor: 0,
            },
          ],
        },
      ],
    });

    expect(result.operatingProfitMinor).toBe(300000);
    expect(result.investingNetMinor).toBe(40000);
    expect(result.profitBeforeFinancingAndIncomeTaxesMinor).toBe(340000);
    expect(result.financingNetMinor).toBe(-25000);
    expect(result.profitBeforeTaxMinor).toBe(315000);
    expect(result.profitForTheYearMinor).toBe(255000);
    expect(result.mpmReconciliations[0]?.mpmAmountMinor).toBe(315000);
  });
});
