import {
  JournalValidationError,
  validateJournalEntry,
  type JournalLine,
} from './journal.js';
import { assertSafeMinorUnits } from './money.js';
import type { AccountType, VoucherType } from './types.js';

export type SourceDocumentType =
  | 'SALES_INVOICE'
  | 'PURCHASE_INVOICE'
  | 'RECEIPT'
  | 'PAYMENT'
  | 'BANK_STATEMENT'
  | 'EXPENSE_BILL'
  | 'FIXED_ASSET_INVOICE'
  | 'CREDIT_NOTE'
  | 'DEBIT_NOTE'
  | 'LOAN_AGREEMENT'
  | 'PAYROLL_DOCUMENT'
  | 'CONTRACT';

export type VoucherLabMode =
  | 'GUIDED'
  | 'PRACTICE'
  | 'EXAMINATION'
  | 'PROFESSIONAL'
  | 'CASE_STUDY';

export interface ExtractedDocumentData {
  documentNumber: string;
  counterparty: string;
  documentDate: string;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  suggestedVoucherType: VoucherType;
  suggestedTreatment: string;
  standardReference: string;
  extractionVerified: boolean;
}

export interface VoucherLabScenario {
  id: string;
  title: string;
  documentType: SourceDocumentType;
  recommendedMode: VoucherLabMode;
  standardReference: string;
  expectedDebitTypes: readonly AccountType[];
  expectedCreditTypes: readonly AccountType[];
  extractedDraft: ExtractedDocumentData;
}

export const STARTER_VOUCHER_LAB_SCENARIOS: readonly VoucherLabScenario[] = [
  {
    id: 'sim-sales-inv',
    title: 'B2B Sales Invoice with Output GST',
    documentType: 'SALES_INVOICE',
    recommendedMode: 'GUIDED',
    standardReference: 'IFRS 15 / Ind AS 115',
    expectedDebitTypes: ['ASSET'],
    expectedCreditTypes: ['INCOME', 'LIABILITY'],
    extractedDraft: {
      documentNumber: 'INV-2026-0101',
      counterparty: 'Apex Retail Ltd',
      documentDate: '2026-04-15',
      currency: 'INR',
      subtotalMinor: 1000000,
      taxMinor: 180000,
      totalMinor: 1180000,
      suggestedVoucherType: 'SALES',
      suggestedTreatment:
        'Debit Trade Receivables for gross invoice total; Credit Operating Revenue (net) and Tax Payable (GST output).',
      standardReference: 'IFRS 15 / Ind AS 115',
      extractionVerified: false,
    },
  },
  {
    id: 'sim-ppe-inv',
    title: 'Fixed Asset Capital Equipment Purchase',
    documentType: 'FIXED_ASSET_INVOICE',
    recommendedMode: 'PRACTICE',
    standardReference: 'IAS 16 / Ind AS 16',
    expectedDebitTypes: ['ASSET'],
    expectedCreditTypes: ['LIABILITY'],
    extractedDraft: {
      documentNumber: 'FA-2026-0042',
      counterparty: 'Precision Machines Pvt Ltd',
      documentDate: '2026-04-18',
      currency: 'INR',
      subtotalMinor: 2500000,
      taxMinor: 0,
      totalMinor: 2500000,
      suggestedVoucherType: 'PURCHASE',
      suggestedTreatment:
        'Capitalise directly attributable acquisition cost to Property, Plant & Equipment (Asset); Credit Trade Payables.',
      standardReference: 'IAS 16 / Ind AS 16',
      extractionVerified: false,
    },
  },
  {
    id: 'sim-payroll',
    title: 'Monthly Payroll & Statutory Withholding',
    documentType: 'PAYROLL_DOCUMENT',
    recommendedMode: 'CASE_STUDY',
    standardReference: 'IAS 19 / Ind AS 19',
    expectedDebitTypes: ['EXPENSE'],
    expectedCreditTypes: ['LIABILITY', 'ASSET'],
    extractedDraft: {
      documentNumber: 'PAY-2026-04',
      counterparty: 'Monthly Staff Payroll',
      documentDate: '2026-04-30',
      currency: 'INR',
      subtotalMinor: 1500000,
      taxMinor: 150000,
      totalMinor: 1500000,
      suggestedVoucherType: 'JOURNAL',
      suggestedTreatment:
        'Debit Employee Benefits Expense for gross payroll; Credit Tax/TDS Payable for withholdings and Cash/Bank for net disbursement.',
      standardReference: 'IAS 19 / Ind AS 19',
      extractionVerified: false,
    },
  },
];

/**
 * Builds an unverified extraction draft from raw source document metadata.
 * Per PART 12, extractionVerified is always false until explicitly verified.
 */
export function buildExtractionDraft(params: {
  documentType: SourceDocumentType;
  documentNumber: string;
  counterparty: string;
  documentDate: string;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
}): ExtractedDocumentData {
  assertSafeMinorUnits(params.subtotalMinor, 'subtotalMinor');
  assertSafeMinorUnits(params.taxMinor, 'taxMinor');
  const totalMinor = params.subtotalMinor + params.taxMinor;

  const voucherTypeMap: Record<SourceDocumentType, VoucherType> = {
    SALES_INVOICE: 'SALES',
    PURCHASE_INVOICE: 'PURCHASE',
    RECEIPT: 'RECEIPT',
    PAYMENT: 'PAYMENT',
    BANK_STATEMENT: 'BANK',
    EXPENSE_BILL: 'PURCHASE',
    FIXED_ASSET_INVOICE: 'PURCHASE',
    CREDIT_NOTE: 'CREDIT_NOTE',
    DEBIT_NOTE: 'DEBIT_NOTE',
    LOAN_AGREEMENT: 'JOURNAL',
    PAYROLL_DOCUMENT: 'JOURNAL',
    CONTRACT: 'JOURNAL',
  };

  return {
    documentNumber: params.documentNumber,
    counterparty: params.counterparty,
    documentDate: params.documentDate,
    currency: params.currency,
    subtotalMinor: params.subtotalMinor,
    taxMinor: params.taxMinor,
    totalMinor,
    suggestedVoucherType: voucherTypeMap[params.documentType],
    suggestedTreatment:
      'Review extracted amounts and assign appropriate debit/credit ledger accounts.',
    standardReference: 'Pending review',
    extractionVerified: false,
  };
}

export interface VoucherLabEvaluationResult {
  isValidDoubleEntry: boolean;
  extractionVerified: boolean;
  canPost: boolean;
  issues: string[];
}

export function evaluateVoucherLabAttempt(params: {
  extractionVerified: boolean;
  voucherType: VoucherType;
  entryDate: string;
  narration: string;
  lines: readonly JournalLine[];
}): VoucherLabEvaluationResult {
  const issues: string[] = [];

  if (!params.extractionVerified) {
    issues.push(
      'Extracted document data must be explicitly verified before posting.',
    );
  }

  let isValidDoubleEntry = false;
  try {
    validateJournalEntry({
      voucherType: params.voucherType,
      entryDate: params.entryDate,
      narration: params.narration,
      lines: params.lines,
    });
    isValidDoubleEntry = true;
  } catch (error) {
    if (error instanceof JournalValidationError) {
      issues.push(...error.issues);
    } else {
      issues.push('Invalid journal entry');
    }
  }

  return {
    isValidDoubleEntry,
    extractionVerified: params.extractionVerified,
    canPost: params.extractionVerified && isValidDoubleEntry,
    issues,
  };
}
