import { describe, expect, it } from 'vitest';
import { computeTrialBalance } from '@ledgerx/accounting-core';
import {
  buildFinancialStatementPackage,
  runCrossStatementReconciliation,
} from '../index.js';

describe('reporting-core: cross-statement reconciliation', () => {
  it('marks statements ready when all mandatory checks pass', () => {
    const tb = computeTrialBalance([
      {
        accountId: 'a-cash',
        code: '1100',
        name: 'Cash and Bank',
        type: 'ASSET',
        normalBalance: 'DEBIT',
        openingBalanceMinor: 200000,
        openingBalanceSide: 'DEBIT',
        periodDebitMinor: 100000,
        periodCreditMinor: 0,
      },
      {
        accountId: 'a-cap',
        code: '3100',
        name: 'Share Capital',
        type: 'EQUITY',
        normalBalance: 'CREDIT',
        openingBalanceMinor: 200000,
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
        periodCreditMinor: 100000,
      },
    ]);

    const pkg = buildFinancialStatementPackage(tb, [], [
      {
        noteKey: 'ACCOUNTING_POLICIES',
        title: 'Significant Accounting Policies',
        content: 'Prepared on accrual basis.',
      },
    ]);

    const report = runCrossStatementReconciliation({
      trialBalance: tb,
      statementPackage: pkg,
      explicitMappings: [
        { accountId: 'a-cash', lineCategory: 'BS_CASH_AND_EQUIVALENTS' },
      ],
      disclosureNotes: [
        {
          noteKey: 'ACCOUNTING_POLICIES',
          title: 'Significant Accounting Policies',
          content: 'Prepared on accrual basis.',
        },
      ],
    });

    expect(report.isReadyForRelease).toBe(true);
    expect(report.failedCount).toBe(0);
    expect(report.unmappedAccounts).toHaveLength(2);
    expect(report.missingDisclosures).toHaveLength(0);
  });

  it('blocks release when trial balance / balance sheet is unbalanced', () => {
    const unbalancedTb = computeTrialBalance([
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
    ]);

    const pkg = buildFinancialStatementPackage(unbalancedTb);
    const report = runCrossStatementReconciliation({
      trialBalance: unbalancedTb,
      statementPackage: pkg,
      explicitMappings: [],
      disclosureNotes: [],
    });

    expect(report.isReadyForRelease).toBe(false);
    expect(report.failedCount).toBeGreaterThan(0);
    expect(report.missingDisclosures).toContain('ACCOUNTING_POLICIES');
  });
});
