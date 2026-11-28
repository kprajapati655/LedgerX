import { describe, expect, it } from 'vitest';
import {
  JournalValidationError,
  NORMAL_BALANCE_BY_ACCOUNT_TYPE,
  formatMinorUnits,
  validateJournalEntry,
} from '../index.js';

describe('accounting-core: double-entry invariants', () => {
  it('maps account types to their standard normal balance', () => {
    expect(NORMAL_BALANCE_BY_ACCOUNT_TYPE).toEqual({
      ASSET: 'DEBIT',
      EXPENSE: 'DEBIT',
      LIABILITY: 'CREDIT',
      EQUITY: 'CREDIT',
      INCOME: 'CREDIT',
    });
  });

  it('validates a balanced compound journal entry', () => {
    const summary = validateJournalEntry({
      voucherType: 'SALES',
      entryDate: '2026-11-28',
      narration: 'Invoice #1001 with output tax',
      lines: [
        { accountId: 'acc-ar', debitMinor: 118000, creditMinor: 0 },
        { accountId: 'acc-rev', debitMinor: 0, creditMinor: 100000 },
        { accountId: 'acc-gst', debitMinor: 0, creditMinor: 18000 },
      ],
    });

    expect(summary).toEqual({
      totalDebitMinor: 118000,
      totalCreditMinor: 118000,
      differenceMinor: 0,
      isBalanced: true,
    });
  });

  it('rejects an unbalanced journal entry', () => {
    expect(() =>
      validateJournalEntry({
        voucherType: 'JOURNAL',
        entryDate: '2026-11-28',
        narration: 'Unbalanced test entry',
        lines: [
          { accountId: 'acc-1', debitMinor: 5000, creditMinor: 0 },
          { accountId: 'acc-2', debitMinor: 0, creditMinor: 4999 },
        ],
      }),
    ).toThrow(JournalValidationError);
  });

  it('rejects a line with both debit and credit populated', () => {
    expect(() =>
      validateJournalEntry({
        voucherType: 'JOURNAL',
        entryDate: '2026-11-28',
        narration: 'Dual-sided line',
        lines: [
          { accountId: 'acc-1', debitMinor: 1000, creditMinor: 1000 },
          { accountId: 'acc-2', debitMinor: 0, creditMinor: 0 },
        ],
      }),
    ).toThrow(JournalValidationError);
  });

  it('rejects fewer than two lines or negative/non-integer amounts', () => {
    expect(() =>
      validateJournalEntry({
        voucherType: 'PAYMENT',
        entryDate: '2026-11-28',
        narration: 'Single line',
        lines: [{ accountId: 'acc-1', debitMinor: 10.5, creditMinor: 0 }],
      }),
    ).toThrow(JournalValidationError);
  });

  it('formats minor units deterministically without floating-point drift', () => {
    expect(formatMinorUnits(1234567)).toBe('12,345.67');
    expect(formatMinorUnits(5)).toBe('0.05');
    expect(formatMinorUnits(-4250)).toBe('-42.50');
  });
});
