import type { TrialBalanceResult } from '@ledgerx/accounting-core';
import { buildFinancialStatementPackage, type DisclosureNoteInput } from './statements.js';
import type { AccountMappingRule } from './types.js';

export type ScheduleIIIDivision = 'DIVISION_I' | 'DIVISION_II' | 'DIVISION_III';

export type CompanyClassification =
  | 'PUBLIC'
  | 'PRIVATE'
  | 'OPC'
  | 'SECTION_8'
  | 'BANKING'
  | 'INSURANCE'
  | 'NBFC';

export interface CompanyComplianceProfileInput {
  companyType: CompanyClassification;
  isIndAsApplicable: boolean;
  isNbfc: boolean;
  isSmallCompany: boolean;
  paidUpCapitalAndReservesMinor: number; // in INR paise (1 Cr = 1,000,000,000 paise)
  totalBorrowingsMinor: number;
  turnoverMinor: number;
}

export interface CaroClauseDefinition {
  clauseNumber: string;
  title: string;
  summary: string;
}

export interface CaroApplicabilityResult {
  recommendedDivision: ScheduleIIIDivision;
  caroApplicable: boolean;
  reason: string;
  applicableClauses: readonly CaroClauseDefinition[];
}

export interface ScheduleIIILineRow {
  code: string;
  label: string;
  section: string;
  currentMinor: number;
  comparativeMinor: number;
}

export interface ScheduleIIIValidationIssue {
  code: string;
  severity: 'ERROR' | 'WARN';
  message: string;
}

export interface ScheduleIIIStatementPackage {
  division: ScheduleIIIDivision;
  amendmentVersion: string;
  applicability: CaroApplicabilityResult;
  balanceSheetRows: ScheduleIIILineRow[];
  profitAndLossRows: ScheduleIIILineRow[];
  totalAssetsCurrentMinor: number;
  totalAssetsComparativeMinor: number;
  totalEquityAndLiabilitiesCurrentMinor: number;
  totalEquityAndLiabilitiesComparativeMinor: number;
  profitForYearCurrentMinor: number;
  profitForYearComparativeMinor: number;
  validations: ScheduleIIIValidationIssue[];
  isCompliant: boolean;
}

const ONE_CRORE_PAISE = 1_000_000_000;
const TEN_CRORE_PAISE = 10_000_000_000;

export const CARO_2020_CLAUSES: readonly CaroClauseDefinition[] = [
  { clauseNumber: '3(i)', title: 'Property, Plant and Equipment & Intangibles', summary: 'Proper records, physical verification, title deeds of immovable properties, and revaluation.' },
  { clauseNumber: '3(ii)', title: 'Inventory & Working Capital Limits', summary: 'Physical verification of inventory and quarterly statements filed with banks/FIs.' },
  { clauseNumber: '3(iii)', title: 'Investments, Guarantees, Security & Loans', summary: 'Terms, schedule of repayment, overdue amounts, and evergreening checks.' },
  { clauseNumber: '3(iv)', title: 'Compliance with Sec 185 & 186', summary: 'Loans, investments, guarantees, and security compliance under Companies Act, 2013.' },
  { clauseNumber: '3(v)', title: 'Deposits Accepted', summary: 'Compliance with RBI directives and Sections 73 to 76 of the Companies Act, 2013.' },
  { clauseNumber: '3(vi)', title: 'Cost Records', summary: 'Maintenance of cost records specified by the Central Government under Sec 148(1).' },
  { clauseNumber: '3(vii)', title: 'Statutory Dues', summary: 'Regularity in depositing undisputed statutory dues (GST, PF, ESI, Income Tax) and disputed dues.' },
  { clauseNumber: '3(viii)', title: 'Unrecorded Income', summary: 'Transactions not recorded in books surrendered or disclosed in tax assessments.' },
  { clauseNumber: '3(ix)', title: 'Default in Repayment of Loans', summary: 'Defaults in repayment to banks/FIs/lenders, wilful defaulter status, and end-use of term loans.' },
  { clauseNumber: '3(x)', title: 'IPO / FPO & Preferential Allotment', summary: 'Application of funds raised via public offer or private placement (Sec 42 / 62).' },
  { clauseNumber: '3(xi)', title: 'Fraud Reporting', summary: 'Any fraud by or on the company noticed or reported during the year.' },
  { clauseNumber: '3(xiv)', title: 'Internal Audit System', summary: 'Commensurate internal audit system and consideration of internal audit reports.' },
  { clauseNumber: '3(xvi)', title: 'RBI NBFC Registration', summary: 'Requirement of registration under Sec 45-IA of the RBI Act, 1934.' },
  { clauseNumber: '3(xvii)', title: 'Cash Losses', summary: 'Whether the company incurred cash losses in the financial year and preceding financial year.' },
  { clauseNumber: '3(xix)', title: 'Material Uncertainty on Going Concern', summary: 'Capability of meeting liabilities existing at balance sheet date within 1 year.' },
  { clauseNumber: '3(xx)', title: 'Corporate Social Responsibility (CSR)', summary: 'Transfer of unspent CSR amount to specified funds under Sec 135.' },
];

/**
 * Evaluates Schedule III Division (I, II, or III) and CARO 2020 applicability
 * strictly using company-specific statutory exemptions and thresholds.
 */
export function evaluateScheduleIIIAndCaroApplicability(
  profile: CompanyComplianceProfileInput,
): CaroApplicabilityResult {
  const recommendedDivision: ScheduleIIIDivision = profile.isNbfc || profile.companyType === 'NBFC'
    ? 'DIVISION_III'
    : profile.isIndAsApplicable
      ? 'DIVISION_II'
      : 'DIVISION_I';

  if (profile.companyType === 'BANKING') {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason: 'Exempt under Paragraph 1(2)(i) of CARO 2020 (Banking company).',
      applicableClauses: [],
    };
  }
  if (profile.companyType === 'INSURANCE') {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason: 'Exempt under Paragraph 1(2)(ii) of CARO 2020 (Insurance company).',
      applicableClauses: [],
    };
  }
  if (profile.companyType === 'SECTION_8') {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason: 'Exempt under Paragraph 1(2)(iii) of CARO 2020 (Section 8 company).',
      applicableClauses: [],
    };
  }
  if (profile.companyType === 'OPC') {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason: 'Exempt under Paragraph 1(2)(iv) of CARO 2020 (One Person Company).',
      applicableClauses: [],
    };
  }
  if (profile.companyType === 'PRIVATE' && profile.isSmallCompany) {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason: 'Exempt under Paragraph 1(2)(iv) of CARO 2020 (Small Company under Sec 2(85)).',
      applicableClauses: [],
    };
  }
  if (
    profile.companyType === 'PRIVATE' &&
    profile.paidUpCapitalAndReservesMinor <= ONE_CRORE_PAISE &&
    profile.totalBorrowingsMinor <= ONE_CRORE_PAISE &&
    profile.turnoverMinor <= TEN_CRORE_PAISE
  ) {
    return {
      recommendedDivision,
      caroApplicable: false,
      reason:
        'Exempt under Paragraph 1(2)(v) of CARO 2020 (Private company within ₹1 Cr capital/borrowings and ₹10 Cr turnover limits).',
      applicableClauses: [],
    };
  }

  return {
    recommendedDivision,
    caroApplicable: true,
    reason:
      profile.companyType === 'PUBLIC'
        ? 'CARO 2020 applies to all Public Companies.'
        : 'CARO 2020 applies because private-company exemption thresholds or status conditions are exceeded.',
    applicableClauses: CARO_2020_CLAUSES,
  };
}

export function buildScheduleIIIStatementPackage(params: {
  division: ScheduleIIIDivision;
  amendmentVersion: string;
  profile: CompanyComplianceProfileInput;
  currentTrialBalance: TrialBalanceResult;
  comparativeTrialBalance?: TrialBalanceResult | null;
  mappings?: readonly AccountMappingRule[];
  disclosureNotes?: readonly DisclosureNoteInput[];
}): ScheduleIIIStatementPackage {
  const {
    division,
    amendmentVersion,
    profile,
    currentTrialBalance,
    comparativeTrialBalance,
    mappings = [],
    disclosureNotes = [],
  } = params;

  const applicability = evaluateScheduleIIIAndCaroApplicability(profile);
  const currentPkg = buildFinancialStatementPackage(
    currentTrialBalance,
    mappings,
    disclosureNotes,
  );
  const compPkg = comparativeTrialBalance
    ? buildFinancialStatementPackage(comparativeTrialBalance, mappings, disclosureNotes)
    : null;

  const compAssetMap = new Map(
    (compPkg?.balanceSheet.assetLines ?? []).map((l) => [l.category, l.amountMinor]),
  );
  const compLiabMap = new Map(
    (compPkg?.balanceSheet.liabilityLines ?? []).map((l) => [l.category, l.amountMinor]),
  );
  const compEqMap = new Map(
    (compPkg?.balanceSheet.equityLines ?? []).map((l) => [l.label, l.amountMinor]),
  );

  const isDiv3 = division === 'DIVISION_III';

  const balanceSheetRows: ScheduleIIILineRow[] = [
    ...currentPkg.balanceSheet.assetLines.map((line) => ({
      code: line.category,
      label: line.label,
      section: isDiv3
        ? line.category.includes('CASH') ||
          line.category.includes('RECEIVABLE') ||
          line.category.includes('INVESTMENT') ||
          line.category.includes('FINANCIAL')
          ? 'Financial Assets'
          : 'Non-Financial Assets'
        : line.category.includes('PPE') ||
            line.category.includes('CWIP') ||
            line.category.includes('INTANGIBLE') ||
            line.category.includes('INVESTMENT') ||
            line.category.includes('DEFERRED_TAX')
          ? 'Non-Current Assets'
          : 'Current Assets',
      currentMinor: line.amountMinor,
      comparativeMinor: compAssetMap.get(line.category) ?? 0,
    })),
    ...currentPkg.balanceSheet.equityLines.map((line) => ({
      code: line.category,
      label: line.label,
      section: 'Equity',
      currentMinor: line.amountMinor,
      comparativeMinor: compEqMap.get(line.label) ?? 0,
    })),
    ...currentPkg.balanceSheet.liabilityLines.map((line) => ({
      code: line.category,
      label: line.label,
      section: isDiv3
        ? line.category.includes('BORROWINGS') ||
          line.category.includes('PAYABLES') ||
          line.category.includes('LEASE')
          ? 'Financial Liabilities'
          : 'Non-Financial Liabilities'
        : line.category.includes('BORROWINGS') ||
            line.category.includes('LEASE') ||
            line.category.includes('DEFERRED_TAX')
          ? 'Non-Current Liabilities'
          : 'Current Liabilities',
      currentMinor: line.amountMinor,
      comparativeMinor: compLiabMap.get(line.category) ?? 0,
    })),
  ];

  const compPlMap = new Map(
    [
      ...(compPkg?.profitAndLoss.revenueLines ?? []),
      ...(compPkg?.profitAndLoss.otherIncomeLines ?? []),
      ...(compPkg?.profitAndLoss.expenseLines ?? []),
      ...(compPkg?.profitAndLoss.taxLines ?? []),
    ].map((l) => [l.category, l.amountMinor]),
  );

  const profitAndLossRows: ScheduleIIILineRow[] = [
    ...currentPkg.profitAndLoss.revenueLines.map((l) => ({
      code: l.category,
      label: l.label,
      section: 'Income',
      currentMinor: l.amountMinor,
      comparativeMinor: compPlMap.get(l.category) ?? 0,
    })),
    ...currentPkg.profitAndLoss.otherIncomeLines.map((l) => ({
      code: l.category,
      label: l.label,
      section: 'Income',
      currentMinor: l.amountMinor,
      comparativeMinor: compPlMap.get(l.category) ?? 0,
    })),
    ...currentPkg.profitAndLoss.expenseLines.map((l) => ({
      code: l.category,
      label: l.label,
      section: 'Expenses',
      currentMinor: l.amountMinor,
      comparativeMinor: compPlMap.get(l.category) ?? 0,
    })),
    ...currentPkg.profitAndLoss.taxLines.map((l) => ({
      code: l.category,
      label: l.label,
      section: 'Tax Expense',
      currentMinor: l.amountMinor,
      comparativeMinor: compPlMap.get(l.category) ?? 0,
    })),
  ];

  const validations: ScheduleIIIValidationIssue[] = [];
  if (!currentPkg.balanceSheet.isBalanced) {
    validations.push({
      code: 'BS_IMBALANCE',
      severity: 'ERROR',
      message: 'Schedule III Balance Sheet Assets do not equal Equity and Liabilities.',
    });
  }
  if (division !== applicability.recommendedDivision) {
    validations.push({
      code: 'DIVISION_MISMATCH',
      severity: 'WARN',
      message: `Selected ${division} differs from recommended ${applicability.recommendedDivision} for this company profile.`,
    });
  }
  if (
    currentTrialBalance.lines.length > 0 &&
    !disclosureNotes.some((n) => n.noteKey.toUpperCase() === 'ACCOUNTING_POLICIES')
  ) {
    validations.push({
      code: 'MISSING_POLICIES_NOTE',
      severity: 'WARN',
      message: 'Significant Accounting Policies disclosure note is missing.',
    });
  }

  return {
    division,
    amendmentVersion,
    applicability,
    balanceSheetRows,
    profitAndLossRows,
    totalAssetsCurrentMinor: currentPkg.balanceSheet.totalAssetsMinor,
    totalAssetsComparativeMinor: compPkg?.balanceSheet.totalAssetsMinor ?? 0,
    totalEquityAndLiabilitiesCurrentMinor:
      currentPkg.balanceSheet.totalEquityAndLiabilitiesMinor,
    totalEquityAndLiabilitiesComparativeMinor:
      compPkg?.balanceSheet.totalEquityAndLiabilitiesMinor ?? 0,
    profitForYearCurrentMinor: currentPkg.profitAndLoss.profitForTheYearMinor,
    profitForYearComparativeMinor:
      compPkg?.profitAndLoss.profitForTheYearMinor ?? 0,
    validations,
    isCompliant: !validations.some((v) => v.severity === 'ERROR'),
  };
}
