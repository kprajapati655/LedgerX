import { describe, expect, it } from 'vitest';
import { buildReversalLines, computeLedgerMovements } from '../index.js';

describe('accounting-core: general ledger & reversals', () => {
  it('computes running balances for DEBIT-normal asset accounts', () => {
    const result = computeLedgerMovements({
      normalBalance: 'DEBIT',
      openingBalanceMinor: 100000,
      openingBalanceSide: 'DEBIT',
      entries: [
        {
          entryId: 'le-1',
          voucherId: 'v-1',
          voucherNumber: 'REC-001',
          voucherType: 'RECEIPT',
          entryDate: '2026-04-05',
          narration: 'Customer receipt',
          debitMinor: 50000,
          creditMinor: 0,
        },
        {
          entryId: 'le-2',
          voucherId: 'v-2',
          voucherNumber: 'PAY-001',
          voucherType: 'PAYMENT',
          entryDate: '2026-04-06',
          narration: 'Rent payment',
          debitMinor: 0,
          creditMinor: 180000,
        },
      ],
    });

    expect(result.rows[0]?.runningBalanceMinor).toBe(150000);
    expect(result.rows[0]?.runningBalanceSide).toBe('DEBIT');
    expect(result.rows[1]?.runningBalanceMinor).toBe(30000);
    expect(result.rows[1]?.runningBalanceSide).toBe('CREDIT');
    expect(result.closingBalanceMinor).toBe(30000);
    expect(result.closingBalanceSide).toBe('CREDIT');
  });

  it('computes running balances for CREDIT-normal liability accounts', () => {
    const result = computeLedgerMovements({
      normalBalance: 'CREDIT',
      openingBalanceMinor: 0,
      openingBalanceSide: 'CREDIT',
      entries: [
        {
          entryId: 'le-1',
          voucherId: 'v-1',
          voucherNumber: 'PUR-001',
          voucherType: 'PURCHASE',
          entryDate: '2026-04-10',
          narration: 'Vendor bill',
          debitMinor: 0,
          creditMinor: 75000,
        },
        {
          entryId: 'le-2',
          voucherId: 'v-2',
          voucherNumber: 'PAY-002',
          voucherType: 'PAYMENT',
          entryDate: '2026-04-12',
          narration: 'Partial payment',
          debitMinor: 25000,
          creditMinor: 0,
        },
      ],
    });

    expect(result.closingBalanceMinor).toBe(50000);
    expect(result.closingBalanceSide).toBe('CREDIT');
  });

  it('builds controlled reversal lines by swapping debits and credits', () => {
    const reversed = buildReversalLines([
      { accountId: 'acc-1', debitMinor: 25000, creditMinor: 0, narration: 'Cash' },
      { accountId: 'acc-2', debitMinor: 0, creditMinor: 25000, narration: 'Sales' },
    ]);

    expect(reversed).toEqual([
      { accountId: 'acc-1', debitMinor: 0, creditMinor: 25000, narration: 'Reversal: Cash' },
      { accountId: 'acc-2', debitMinor: 25000, creditMinor: 0, narration: 'Reversal: Sales' },
    ]);
  });
});
