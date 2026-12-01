import { describe, expect, it } from 'vitest';
import {
  STARTER_VOUCHER_LAB_SCENARIOS,
  buildExtractionDraft,
  evaluateVoucherLabAttempt,
} from '../index.js';

describe('accounting-core: voucher lab', () => {
  it('defaults extracted drafts to extractionVerified = false', () => {
    for (const scenario of STARTER_VOUCHER_LAB_SCENARIOS) {
      expect(scenario.extractedDraft.extractionVerified).toBe(false);
    }

    const draft = buildExtractionDraft({
      documentType: 'EXPENSE_BILL',
      documentNumber: 'BILL-101',
      counterparty: 'Cloud Host Inc',
      documentDate: '2026-04-20',
      currency: 'USD',
      subtotalMinor: 50000,
      taxMinor: 5000,
    });

    expect(draft.totalMinor).toBe(55000);
    expect(draft.extractionVerified).toBe(false);
    expect(draft.suggestedVoucherType).toBe('PURCHASE');
  });

  it('blocks posting when extraction is not verified even if journal is balanced', () => {
    const res = evaluateVoucherLabAttempt({
      extractionVerified: false,
      voucherType: 'PURCHASE',
      entryDate: '2026-04-20',
      narration: 'Cloud hosting bill',
      lines: [
        { accountId: 'acc-exp', debitMinor: 55000, creditMinor: 0 },
        { accountId: 'acc-ap', debitMinor: 0, creditMinor: 55000 },
      ],
    });

    expect(res.isValidDoubleEntry).toBe(true);
    expect(res.canPost).toBe(false);
    expect(res.issues[0]).toContain('explicitly verified');
  });

  it('allows posting when extraction is verified and double-entry is balanced', () => {
    const res = evaluateVoucherLabAttempt({
      extractionVerified: true,
      voucherType: 'PURCHASE',
      entryDate: '2026-04-20',
      narration: 'Cloud hosting bill',
      lines: [
        { accountId: 'acc-exp', debitMinor: 55000, creditMinor: 0 },
        { accountId: 'acc-ap', debitMinor: 0, creditMinor: 55000 },
      ],
    });

    expect(res.canPost).toBe(true);
    expect(res.issues).toHaveLength(0);
  });
});
