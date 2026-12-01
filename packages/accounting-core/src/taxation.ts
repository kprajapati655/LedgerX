export type TaxJurisdictionCode = 'IN' | 'UK' | 'US' | 'SG' | 'AE';

export type TaxRuleCategory =
  | 'GST'
  | 'TDS'
  | 'TCS'
  | 'INCOME_TAX'
  | 'DEFERRED_TAX'
  | 'VAT'
  | 'SALES_TAX'
  | 'CORPORATE_TAX'
  | 'WITHHOLDING_TAX';

export interface VersionedTaxRule {
  ruleCode: string;
  jurisdiction: string;
  taxCategory: TaxRuleCategory;
  title: string;
  versionNumber: number;
  rateBps: number; // e.g. 1800 = 18.00%, 1000 = 10.00%
  thresholdMinor: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo: string | null; // YYYY-MM-DD | null
  isActive: boolean;
}

export const STARTER_TAX_RULES: readonly VersionedTaxRule[] = [
  {
    ruleCode: 'IN_GST_18',
    jurisdiction: 'IN',
    taxCategory: 'GST',
    title: 'India Standard GST 18% (CGST 9% + SGST 9% / IGST 18%)',
    versionNumber: 1,
    rateBps: 1800,
    thresholdMinor: 0,
    effectiveFrom: '2017-07-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'IN_GST_12',
    jurisdiction: 'IN',
    taxCategory: 'GST',
    title: 'India GST 12% (CGST 6% + SGST 6% / IGST 12%)',
    versionNumber: 1,
    rateBps: 1200,
    thresholdMinor: 0,
    effectiveFrom: '2017-07-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'IN_TDS_194J',
    jurisdiction: 'IN',
    taxCategory: 'TDS',
    title: 'India TDS u/s 194J — Professional & Technical Fees (10%)',
    versionNumber: 1,
    rateBps: 1000,
    thresholdMinor: 3_000_000, // INR 30,000
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'IN_TDS_194C',
    jurisdiction: 'IN',
    taxCategory: 'TDS',
    title: 'India TDS u/s 194C — Contractor Payment (2%)',
    versionNumber: 1,
    rateBps: 200,
    thresholdMinor: 3_000_000, // INR 30,000 single payment
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'IN_TCS_206C1H',
    jurisdiction: 'IN',
    taxCategory: 'TCS',
    title: 'India TCS u/s 206C(1H) — Sale of Goods (0.1%)',
    versionNumber: 1,
    rateBps: 10,
    thresholdMinor: 500_000_000, // INR 50,00,000
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'IN_CORP_22BAA',
    jurisdiction: 'IN',
    taxCategory: 'INCOME_TAX',
    title: 'India Domestic Company Tax u/s 115BAA (25.17% effective)',
    versionNumber: 1,
    rateBps: 2517,
    thresholdMinor: 0,
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'UK_VAT_20',
    jurisdiction: 'UK',
    taxCategory: 'VAT',
    title: 'UK Standard VAT (20%) — International Extension',
    versionNumber: 1,
    rateBps: 2000,
    thresholdMinor: 0,
    effectiveFrom: '2024-01-01',
    effectiveTo: null,
    isActive: true,
  },
  {
    ruleCode: 'US_SALES_TAX_DEFAULT',
    jurisdiction: 'US',
    taxCategory: 'SALES_TAX',
    title: 'US State Sales Tax Template (8%) — International Extension',
    versionNumber: 1,
    rateBps: 800,
    thresholdMinor: 0,
    effectiveFrom: '2024-01-01',
    effectiveTo: null,
    isActive: true,
  },
];

export function resolveTaxRuleVersion(
  rules: readonly VersionedTaxRule[],
  params: {
    jurisdiction: string;
    ruleCode: string;
    applicableDate: string;
  },
): VersionedTaxRule | null {
  const candidates = rules
    .filter(
      (r) =>
        r.isActive &&
        r.jurisdiction === params.jurisdiction &&
        r.ruleCode === params.ruleCode &&
        r.effectiveFrom <= params.applicableDate &&
        (r.effectiveTo === null || params.applicableDate <= r.effectiveTo),
    )
    .sort((a, b) => b.versionNumber - a.versionNumber);

  return candidates[0] ?? null;
}

export interface GstCalculationInput {
  taxableAmountMinor: number;
  rateBps: number;
  supplierStateCode: string;
  recipientStateCode: string;
  itcEligible: boolean;
}

export interface GstCalculationResult {
  supplyType: 'INTRA_STATE' | 'INTER_STATE';
  taxableAmountMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalTaxMinor: number;
  eligibleItcMinor: number;
  totalInvoiceMinor: number;
}

export function computeGstBreakdown(
  input: GstCalculationInput,
): GstCalculationResult {
  const taxable = Math.max(0, Math.round(input.taxableAmountMinor));
  const totalTaxMinor = Math.round((taxable * input.rateBps) / 10000);
  const isIntraState =
    input.supplierStateCode.trim().toUpperCase() ===
    input.recipientStateCode.trim().toUpperCase();

  let cgstMinor = 0;
  let sgstMinor = 0;
  let igstMinor = 0;

  if (isIntraState) {
    cgstMinor = Math.floor(totalTaxMinor / 2);
    sgstMinor = totalTaxMinor - cgstMinor;
  } else {
    igstMinor = totalTaxMinor;
  }

  return {
    supplyType: isIntraState ? 'INTRA_STATE' : 'INTER_STATE',
    taxableAmountMinor: taxable,
    cgstMinor,
    sgstMinor,
    igstMinor,
    totalTaxMinor,
    eligibleItcMinor: input.itcEligible ? totalTaxMinor : 0,
    totalInvoiceMinor: taxable + totalTaxMinor,
  };
}

export interface GstReconciliationLineInput {
  invoiceNumber: string;
  supplierGstin: string;
  booksTaxMinor: number;
  portalTaxMinor: number;
}

export type GstMatchStatus =
  | 'MATCHED'
  | 'MISMATCH_AMOUNT'
  | 'MISSING_IN_BOOKS'
  | 'MISSING_IN_PORTAL';

export interface GstReconciliationLineResult extends GstReconciliationLineInput {
  varianceMinor: number;
  matchStatus: GstMatchStatus;
}

export function evaluateGstReconciliationLine(
  line: GstReconciliationLineInput,
): GstReconciliationLineResult {
  const books = Math.max(0, Math.round(line.booksTaxMinor));
  const portal = Math.max(0, Math.round(line.portalTaxMinor));
  const varianceMinor = books - portal;

  let matchStatus: GstMatchStatus = 'MATCHED';
  if (books > 0 && portal === 0) {
    matchStatus = 'MISSING_IN_PORTAL';
  } else if (books === 0 && portal > 0) {
    matchStatus = 'MISSING_IN_BOOKS';
  } else if (varianceMinor !== 0) {
    matchStatus = 'MISMATCH_AMOUNT';
  }

  return {
    invoiceNumber: line.invoiceNumber,
    supplierGstin: line.supplierGstin,
    booksTaxMinor: books,
    portalTaxMinor: portal,
    varianceMinor,
    matchStatus,
  };
}

export interface WithholdingCalculationInput {
  grossAmountMinor: number;
  rateBps: number;
  thresholdMinor: number;
  cumulativePriorMinor?: number;
}

export interface WithholdingCalculationResult {
  thresholdCrossed: boolean;
  taxMinor: number;
  netPayableMinor: number;
}

export function computeWithholdingTax(
  input: WithholdingCalculationInput,
): WithholdingCalculationResult {
  const gross = Math.max(0, Math.round(input.grossAmountMinor));
  const prior = Math.max(0, Math.round(input.cumulativePriorMinor ?? 0));
  const thresholdCrossed = gross + prior >= input.thresholdMinor;

  const taxMinor = thresholdCrossed
    ? Math.round((gross * input.rateBps) / 10000)
    : 0;

  return {
    thresholdCrossed,
    taxMinor,
    netPayableMinor: gross - taxMinor,
  };
}

export interface IncomeTaxComputationInput {
  accountingProfitMinor: number;
  permanentDiffMinor: number;
  temporaryDiffMinor: number; // +ve = deductible temporary diff (DTA), -ve = taxable temporary diff (DTL)
  taxRateBps: number;
}

export interface IncomeTaxComputationResult {
  accountingProfitMinor: number;
  taxableIncomeMinor: number;
  currentTaxMinor: number;
  deferredTaxAssetMinor: number;
  deferredTaxLiabilityMinor: number;
  netDeferredTaxExpenseMinor: number;
  totalTaxExpenseMinor: number;
  effectiveTaxRateBps: number;
}

export function computeCurrentAndDeferredTax(
  input: IncomeTaxComputationInput,
): IncomeTaxComputationResult {
  const accountingProfitMinor = Math.round(input.accountingProfitMinor);
  const taxableIncomeMinor = Math.max(
    0,
    accountingProfitMinor +
      Math.round(input.permanentDiffMinor) +
      Math.round(input.temporaryDiffMinor),
  );
  const currentTaxMinor = Math.round(
    (taxableIncomeMinor * input.taxRateBps) / 10000,
  );

  const temp = Math.round(input.temporaryDiffMinor);
  const deferredTaxAssetMinor =
    temp > 0 ? Math.round((temp * input.taxRateBps) / 10000) : 0;
  const deferredTaxLiabilityMinor =
    temp < 0 ? Math.round((Math.abs(temp) * input.taxRateBps) / 10000) : 0;

  const netDeferredTaxExpenseMinor =
    deferredTaxLiabilityMinor - deferredTaxAssetMinor;
  const totalTaxExpenseMinor = currentTaxMinor + netDeferredTaxExpenseMinor;
  const effectiveTaxRateBps =
    accountingProfitMinor > 0
      ? Math.round((totalTaxExpenseMinor * 10000) / accountingProfitMinor)
      : 0;

  return {
    accountingProfitMinor,
    taxableIncomeMinor,
    currentTaxMinor,
    deferredTaxAssetMinor,
    deferredTaxLiabilityMinor,
    netDeferredTaxExpenseMinor,
    totalTaxExpenseMinor,
    effectiveTaxRateBps,
  };
}
