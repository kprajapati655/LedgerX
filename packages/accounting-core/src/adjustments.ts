import type { JournalLine } from './journal.js';
import { assertSafeMinorUnits } from './money.js';

export type DepreciationMethod = 'STRAIGHT_LINE' | 'WRITTEN_DOWN_VALUE';

export interface StraightLineInput {
  costMinor: number;
  residualValueMinor: number;
  usefulLifePeriods: number;
  accumulatedMinor: number;
  periodIndex: number; // 1-based period counter
}

export interface WrittenDownValueInput {
  costMinor: number;
  residualValueMinor: number;
  annualRateBps: number; // e.g., 1500 = 15.00% p.a.
  accumulatedMinor: number;
  periodsPerYear?: number;
}

export interface ProRataInput {
  totalAmountMinor: number;
  totalPeriods: number;
  recognizedMinor: number;
  periodIndex: number; // 1-based
}

export interface ProvisionDeltaInput {
  targetProvisionMinor: number;
  currentProvisionMinor: number;
}

/**
 * Straight-Line Depreciation / Amortisation in exact integer minor units.
 * Reconciles integer division remainder on the final useful-life period.
 */
export function computeStraightLinePeriodAmount(input: StraightLineInput): number {
  assertSafeMinorUnits(input.costMinor, 'costMinor');
  assertSafeMinorUnits(input.residualValueMinor, 'residualValueMinor');
  assertSafeMinorUnits(input.accumulatedMinor, 'accumulatedMinor');

  if (!Number.isInteger(input.usefulLifePeriods) || input.usefulLifePeriods <= 0) {
    throw new RangeError('usefulLifePeriods must be a positive integer');
  }
  if (!Number.isInteger(input.periodIndex) || input.periodIndex <= 0) {
    throw new RangeError('periodIndex must be a positive integer');
  }

  const depreciableBase = Math.max(0, input.costMinor - input.residualValueMinor);
  const remaining = Math.max(0, depreciableBase - input.accumulatedMinor);
  if (remaining === 0) {
    return 0;
  }

  if (input.periodIndex >= input.usefulLifePeriods) {
    return remaining;
  }

  const perPeriod = Math.floor(depreciableBase / input.usefulLifePeriods);
  return Math.min(remaining, perPeriod);
}

/**
 * Written-Down Value (Reducing Balance) Depreciation in exact integer minor units.
 * Annual rate is expressed in basis points (10,000 bps = 100%).
 */
export function computeWrittenDownValuePeriodAmount(
  input: WrittenDownValueInput,
): number {
  assertSafeMinorUnits(input.costMinor, 'costMinor');
  assertSafeMinorUnits(input.residualValueMinor, 'residualValueMinor');
  assertSafeMinorUnits(input.accumulatedMinor, 'accumulatedMinor');

  if (!Number.isInteger(input.annualRateBps) || input.annualRateBps <= 0 || input.annualRateBps > 10_000) {
    throw new RangeError('annualRateBps must be between 1 and 10000');
  }

  const periodsPerYear = input.periodsPerYear ?? 12;
  if (!Number.isInteger(periodsPerYear) || periodsPerYear <= 0) {
    throw new RangeError('periodsPerYear must be a positive integer');
  }

  const carryingAmount = Math.max(0, input.costMinor - input.accumulatedMinor);
  const maxDepreciable = Math.max(0, carryingAmount - input.residualValueMinor);
  if (maxDepreciable === 0) {
    return 0;
  }

  const rawPeriod = Math.round(
    (carryingAmount * input.annualRateBps) / (10_000 * periodsPerYear),
  );
  return Math.min(maxDepreciable, Math.max(0, rawPeriod));
}

/**
 * Pro-rata recognition for Accruals and Prepayments in exact integer minor units.
 */
export function computeProRataRecognition(input: ProRataInput): number {
  assertSafeMinorUnits(input.totalAmountMinor, 'totalAmountMinor');
  assertSafeMinorUnits(input.recognizedMinor, 'recognizedMinor');

  if (!Number.isInteger(input.totalPeriods) || input.totalPeriods <= 0) {
    throw new RangeError('totalPeriods must be a positive integer');
  }
  if (!Number.isInteger(input.periodIndex) || input.periodIndex <= 0) {
    throw new RangeError('periodIndex must be a positive integer');
  }

  const remaining = Math.max(0, input.totalAmountMinor - input.recognizedMinor);
  if (remaining === 0) {
    return 0;
  }

  if (input.periodIndex >= input.totalPeriods) {
    return remaining;
  }

  const perPeriod = Math.floor(input.totalAmountMinor / input.totalPeriods);
  return Math.min(remaining, perPeriod);
}

/**
 * Computes incremental provision or reversal delta for Bad Debts, ECL, and Provisions.
 * Positive delta = increase provision (Dr Expense / Cr Provision).
 * Negative delta = release excess provision (Dr Provision / Cr Income or Expense).
 */
export function computeProvisionDelta(input: ProvisionDeltaInput): number {
  assertSafeMinorUnits(input.targetProvisionMinor, 'targetProvisionMinor');
  assertSafeMinorUnits(input.currentProvisionMinor, 'currentProvisionMinor');
  return input.targetProvisionMinor - input.currentProvisionMinor;
}

/**
 * Builds balanced double-entry JournalLine[] for an adjustment amount.
 */
export function buildAdjustmentVoucherLines(params: {
  debitAccountId: string;
  creditAccountId: string;
  amountMinor: number;
  narration?: string;
}): JournalLine[] {
  assertSafeMinorUnits(params.amountMinor, 'amountMinor');
  if (params.amountMinor === 0) {
    throw new RangeError('Adjustment amountMinor must be greater than zero');
  }

  return [
    {
      accountId: params.debitAccountId,
      debitMinor: params.amountMinor,
      creditMinor: 0,
      narration: params.narration,
    },
    {
      accountId: params.creditAccountId,
      debitMinor: 0,
      creditMinor: params.amountMinor,
      narration: params.narration,
    },
  ];
}
