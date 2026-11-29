import { assertSafeMinorUnits } from './money.js';
import type { AccountType, NormalBalance } from './types.js';

export interface TrialBalanceAccountInput {
  accountId: string;
  code: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  openingBalanceMinor: number;
  openingBalanceSide: NormalBalance;
  periodDebitMinor: number;
  periodCreditMinor: number;
}

export interface TrialBalanceLine {
  accountId: string;
  code: string;
  name: string;
  type: AccountType;
  openingDebitMinor: number;
  openingCreditMinor: number;
  periodDebitMinor: number;
  periodCreditMinor: number;
  closingDebitMinor: number;
  closingCreditMinor: number;
}

export interface TrialBalanceResult {
  lines: TrialBalanceLine[];
  totalOpeningDebitMinor: number;
  totalOpeningCreditMinor: number;
  totalPeriodDebitMinor: number;
  totalPeriodCreditMinor: number;
  totalClosingDebitMinor: number;
  totalClosingCreditMinor: number;
  differenceMinor: number;
  isBalanced: boolean;
}

/**
 * Aggregates account opening balances and posted period movements into a Trial Balance.
 * Enforces debit/credit net closing presentation and reports exact differenceMinor.
 */
export function computeTrialBalance(
  accounts: readonly TrialBalanceAccountInput[],
): TrialBalanceResult {
  let totalOpeningDebitMinor = 0;
  let totalOpeningCreditMinor = 0;
  let totalPeriodDebitMinor = 0;
  let totalPeriodCreditMinor = 0;
  let totalClosingDebitMinor = 0;
  let totalClosingCreditMinor = 0;

  const lines: TrialBalanceLine[] = [];

  for (const acc of accounts) {
    assertSafeMinorUnits(acc.openingBalanceMinor, `${acc.code} openingBalanceMinor`);
    assertSafeMinorUnits(acc.periodDebitMinor, `${acc.code} periodDebitMinor`);
    assertSafeMinorUnits(acc.periodCreditMinor, `${acc.code} periodCreditMinor`);

    const openingDebitMinor =
      acc.openingBalanceSide === 'DEBIT' ? acc.openingBalanceMinor : 0;
    const openingCreditMinor =
      acc.openingBalanceSide === 'CREDIT' ? acc.openingBalanceMinor : 0;

    const netDebit =
      openingDebitMinor + acc.periodDebitMinor - (openingCreditMinor + acc.periodCreditMinor);

    const closingDebitMinor = netDebit > 0 ? netDebit : 0;
    const closingCreditMinor = netDebit < 0 ? Math.abs(netDebit) : 0;

    if (
      openingDebitMinor === 0 &&
      openingCreditMinor === 0 &&
      acc.periodDebitMinor === 0 &&
      acc.periodCreditMinor === 0
    ) {
      continue;
    }

    totalOpeningDebitMinor += openingDebitMinor;
    totalOpeningCreditMinor += openingCreditMinor;
    totalPeriodDebitMinor += acc.periodDebitMinor;
    totalPeriodCreditMinor += acc.periodCreditMinor;
    totalClosingDebitMinor += closingDebitMinor;
    totalClosingCreditMinor += closingCreditMinor;

    lines.push({
      accountId: acc.accountId,
      code: acc.code,
      name: acc.name,
      type: acc.type,
      openingDebitMinor,
      openingCreditMinor,
      periodDebitMinor: acc.periodDebitMinor,
      periodCreditMinor: acc.periodCreditMinor,
      closingDebitMinor,
      closingCreditMinor,
    });
  }

  const differenceMinor = totalClosingDebitMinor - totalClosingCreditMinor;

  return {
    lines,
    totalOpeningDebitMinor,
    totalOpeningCreditMinor,
    totalPeriodDebitMinor,
    totalPeriodCreditMinor,
    totalClosingDebitMinor,
    totalClosingCreditMinor,
    differenceMinor,
    isBalanced: differenceMinor === 0,
  };
}
