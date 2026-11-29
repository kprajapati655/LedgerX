import { assertSafeMinorUnits } from './money.js';
import type { NormalBalance } from './types.js';

export interface LedgerMovementInput {
  entryId: string;
  voucherId: string;
  voucherNumber: string;
  voucherType: string;
  entryDate: string;
  narration: string;
  debitMinor: number;
  creditMinor: number;
}

export interface LedgerMovementRow extends LedgerMovementInput {
  runningBalanceMinor: number;
  runningBalanceSide: NormalBalance;
}

export interface LedgerComputationInput {
  normalBalance: NormalBalance;
  openingBalanceMinor: number;
  openingBalanceSide: NormalBalance;
  entries: readonly LedgerMovementInput[];
}

export interface LedgerComputationResult {
  openingBalanceMinor: number;
  openingBalanceSide: NormalBalance;
  totalDebitMinor: number;
  totalCreditMinor: number;
  closingBalanceMinor: number;
  closingBalanceSide: NormalBalance;
  rows: LedgerMovementRow[];
}

function toSignedByNormal(
  amountMinor: number,
  side: NormalBalance,
  normalBalance: NormalBalance,
): number {
  assertSafeMinorUnits(amountMinor, 'openingBalanceMinor');
  return side === normalBalance ? amountMinor : -amountMinor;
}

function fromSignedByNormal(
  signedMinor: number,
  normalBalance: NormalBalance,
): { amountMinor: number; side: NormalBalance } {
  if (signedMinor >= 0) {
    return { amountMinor: signedMinor, side: normalBalance };
  }
  return {
    amountMinor: Math.abs(signedMinor),
    side: normalBalance === 'DEBIT' ? 'CREDIT' : 'DEBIT',
  };
}

/**
 * Computes chronological General Ledger running balances respecting
 * the account's normal balance (DEBIT for Assets/Expenses, CREDIT for Liabilities/Equity/Income).
 */
export function computeLedgerMovements(
  input: LedgerComputationInput,
): LedgerComputationResult {
  let runningSigned = toSignedByNormal(
    input.openingBalanceMinor,
    input.openingBalanceSide,
    input.normalBalance,
  );

  let totalDebitMinor = 0;
  let totalCreditMinor = 0;

  const rows: LedgerMovementRow[] = input.entries.map((entry) => {
    assertSafeMinorUnits(entry.debitMinor, 'debitMinor');
    assertSafeMinorUnits(entry.creditMinor, 'creditMinor');

    totalDebitMinor += entry.debitMinor;
    totalCreditMinor += entry.creditMinor;

    const delta =
      input.normalBalance === 'DEBIT'
        ? entry.debitMinor - entry.creditMinor
        : entry.creditMinor - entry.debitMinor;

    runningSigned += delta;
    const { amountMinor, side } = fromSignedByNormal(
      runningSigned,
      input.normalBalance,
    );

    return {
      ...entry,
      runningBalanceMinor: amountMinor,
      runningBalanceSide: side,
    };
  });

  const closing = fromSignedByNormal(runningSigned, input.normalBalance);

  return {
    openingBalanceMinor: input.openingBalanceMinor,
    openingBalanceSide: input.openingBalanceSide,
    totalDebitMinor,
    totalCreditMinor,
    closingBalanceMinor: closing.amountMinor,
    closingBalanceSide: closing.side,
    rows,
  };
}
