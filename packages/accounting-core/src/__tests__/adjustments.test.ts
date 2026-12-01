import { describe, expect, it } from 'vitest';
import {
  buildAdjustmentVoucherLines,
  computeProRataRecognition,
  computeProvisionDelta,
  computeStraightLinePeriodAmount,
  computeWrittenDownValuePeriodAmount,
  validateJournalEntry,
} from '../index.js';

describe('accounting-core: adjustments engine', () => {
  it('computes straight-line depreciation and reconciles remainder on final period', () => {
    const p1 = computeStraightLinePeriodAmount({
      costMinor: 100000,
      residualValueMinor: 0,
      usefulLifePeriods: 3,
      accumulatedMinor: 0,
      periodIndex: 1,
    });
    const p3 = computeStraightLinePeriodAmount({
      costMinor: 100000,
      residualValueMinor: 0,
      usefulLifePeriods: 3,
      accumulatedMinor: 66666,
      periodIndex: 3,
    });

    expect(p1).toBe(33333);
    expect(p3).toBe(33334);
  });

  it('computes written-down value depreciation floored at residual value', () => {
    const monthly = computeWrittenDownValuePeriodAmount({
      costMinor: 1200000,
      residualValueMinor: 100000,
      annualRateBps: 1200, // 12%
      accumulatedMinor: 0,
      periodsPerYear: 12,
    });
    expect(monthly).toBe(12000);

    const floored = computeWrittenDownValuePeriodAmount({
      costMinor: 120000,
      residualValueMinor: 100000,
      annualRateBps: 5000,
      accumulatedMinor: 19000,
      periodsPerYear: 12,
    });
    expect(floored).toBe(1000);
  });

  it('computes pro-rata accrual/prepayment recognition and ECL provision delta', () => {
    const month1 = computeProRataRecognition({
      totalAmountMinor: 120000,
      totalPeriods: 12,
      recognizedMinor: 0,
      periodIndex: 1,
    });
    expect(month1).toBe(10000);

    expect(
      computeProvisionDelta({
        targetProvisionMinor: 45000,
        currentProvisionMinor: 30000,
      }),
    ).toBe(15000);

    expect(
      computeProvisionDelta({
        targetProvisionMinor: 20000,
        currentProvisionMinor: 30000,
      }),
    ).toBe(-10000);
  });

  it('builds balanced ADJUSTMENT voucher lines passing validateJournalEntry', () => {
    const lines = buildAdjustmentVoucherLines({
      debitAccountId: 'acc-dep-exp',
      creditAccountId: 'acc-accum-dep',
      amountMinor: 12000,
      narration: 'Monthly depreciation',
    });

    const summary = validateJournalEntry({
      voucherType: 'ADJUSTMENT',
      entryDate: '2026-04-30',
      narration: 'Monthly depreciation',
      lines,
    });

    expect(summary.isBalanced).toBe(true);
    expect(summary.totalDebitMinor).toBe(12000);
  });
});
