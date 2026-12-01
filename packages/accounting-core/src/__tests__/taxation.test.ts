import { describe, expect, it } from 'vitest';
import {
  STARTER_TAX_RULES,
  computeCurrentAndDeferredTax,
  computeGstBreakdown,
  computeWithholdingTax,
  evaluateGstReconciliationLine,
  resolveTaxRuleVersion,
} from '../taxation.js';

describe('Version-controlled Taxation Engine', () => {
  it('resolves latest active tax rule by jurisdiction and applicable date', () => {
    const rules = [
      ...STARTER_TAX_RULES,
      {
        ruleCode: 'IN_GST_18',
        jurisdiction: 'IN',
        taxCategory: 'GST' as const,
        title: 'India GST 18% v2',
        versionNumber: 2,
        rateBps: 1800,
        thresholdMinor: 0,
        effectiveFrom: '2026-04-01',
        effectiveTo: null,
        isActive: true,
      },
    ];

    const v1 = resolveTaxRuleVersion(rules, {
      jurisdiction: 'IN',
      ruleCode: 'IN_GST_18',
      applicableDate: '2025-10-01',
    });
    expect(v1?.versionNumber).toBe(1);

    const v2 = resolveTaxRuleVersion(rules, {
      jurisdiction: 'IN',
      ruleCode: 'IN_GST_18',
      applicableDate: '2026-06-01',
    });
    expect(v2?.versionNumber).toBe(2);
  });

  it('splits intra-state GST into CGST + SGST and inter-state into IGST', () => {
    const intra = computeGstBreakdown({
      taxableAmountMinor: 100_000,
      rateBps: 1800,
      supplierStateCode: 'MH',
      recipientStateCode: 'MH',
      itcEligible: true,
    });
    expect(intra.supplyType).toBe('INTRA_STATE');
    expect(intra.cgstMinor).toBe(9_000);
    expect(intra.sgstMinor).toBe(9_000);
    expect(intra.igstMinor).toBe(0);
    expect(intra.eligibleItcMinor).toBe(18_000);

    const inter = computeGstBreakdown({
      taxableAmountMinor: 100_000,
      rateBps: 1800,
      supplierStateCode: 'MH',
      recipientStateCode: 'KA',
      itcEligible: false,
    });
    expect(inter.supplyType).toBe('INTER_STATE');
    expect(inter.igstMinor).toBe(18_000);
    expect(inter.eligibleItcMinor).toBe(0);
  });

  it('reconciles GST ITC books vs portal and computes TDS threshold', () => {
    expect(
      evaluateGstReconciliationLine({
        invoiceNumber: 'INV-001',
        supplierGstin: '27AAAAA0000A1Z5',
        booksTaxMinor: 18_000,
        portalTaxMinor: 15_000,
      }).matchStatus,
    ).toBe('MISMATCH_AMOUNT');

    const belowThreshold = computeWithholdingTax({
      grossAmountMinor: 2_000_000,
      rateBps: 1000,
      thresholdMinor: 3_000_000,
    });
    expect(belowThreshold.thresholdCrossed).toBe(false);
    expect(belowThreshold.taxMinor).toBe(0);

    const aboveThreshold = computeWithholdingTax({
      grossAmountMinor: 5_000_000,
      rateBps: 1000,
      thresholdMinor: 3_000_000,
    });
    expect(aboveThreshold.thresholdCrossed).toBe(true);
    expect(aboveThreshold.taxMinor).toBe(500_000);
  });

  it('computes Current Tax and Deferred Tax Asset/Liability', () => {
    const res = computeCurrentAndDeferredTax({
      accountingProfitMinor: 1_000_000,
      permanentDiffMinor: 100_000,
      temporaryDiffMinor: 200_000,
      taxRateBps: 2500,
    });
    expect(res.taxableIncomeMinor).toBe(1_300_000);
    expect(res.currentTaxMinor).toBe(325_000);
    expect(res.deferredTaxAssetMinor).toBe(50_000);
    expect(res.deferredTaxLiabilityMinor).toBe(0);
    expect(res.totalTaxExpenseMinor).toBe(275_000);
  });
});
