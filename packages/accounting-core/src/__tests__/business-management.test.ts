import { describe, expect, it } from 'vitest';
import {
  buildBusinessVoucherDraft,
  computePartyAging,
  computeStockValuation,
} from '../business-management.js';

describe('Business Management pure engine', () => {
  it('computes FIFO and Weighted Average stock valuation accurately', () => {
    const movements = [
      { type: 'IN' as const, quantity: 10, unitCostMinor: 1000 },
      { type: 'IN' as const, quantity: 10, unitCostMinor: 1200 },
      { type: 'OUT' as const, quantity: 15 },
    ];

    const fifo = computeStockValuation('FIFO', movements);
    expect(fifo.closingQty).toBe(5);
    expect(fifo.cogsMinor).toBe(10 * 1000 + 5 * 1200);
    expect(fifo.closingValueMinor).toBe(5 * 1200);

    const wavg = computeStockValuation('WEIGHTED_AVERAGE', movements);
    expect(wavg.closingQty).toBe(5);
    expect(wavg.cogsMinor).toBe(16_500);
    expect(wavg.closingValueMinor).toBe(5_500);
  });

  it('computes AR/AP aging buckets and balanced accounting voucher drafts', () => {
    const aging = computePartyAging([
      { outstandingMinor: 10_000, ageDays: 15 },
      { outstandingMinor: 20_000, ageDays: 45 },
      { outstandingMinor: 30_000, ageDays: 75 },
      { outstandingMinor: 40_000, ageDays: 110 },
    ]);
    expect(aging.totalOutstandingMinor).toBe(100_000);
    expect(aging.bucket90PlusMinor).toBe(40_000);

    const draft = buildBusinessVoucherDraft({
      operation: 'SALE',
      amountMinor: 50_000,
      narration: 'Sales Bill #101',
    });
    const debit = draft
      .filter((d) => d.side === 'DEBIT')
      .reduce((a, b) => a + b.amountMinor, 0);
    const credit = draft
      .filter((d) => d.side === 'CREDIT')
      .reduce((a, b) => a + b.amountMinor, 0);
    expect(debit).toBe(credit);
    expect(debit).toBe(50_000);
  });
});
