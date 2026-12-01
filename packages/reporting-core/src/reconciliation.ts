import type { TrialBalanceResult } from '@ledgerx/accounting-core';
import type { DisclosureNoteInput } from './statements.js';
import type {
  AccountMappingRule,
  FinancialStatementPackage,
} from './types.js';

export type ReconciliationCheckStatus = 'PASS' | 'FAIL' | 'WARN';

export interface ReconciliationCheckItem {
  code:
    | 'TB_TO_BS'
    | 'PL_TO_EQUITY'
    | 'OCI_TO_SOCE'
    | 'CASH_FLOW_TO_CASH'
    | 'PPE_NOTE_TO_BS'
    | 'TAX_EXPENSE_TO_DISCLOSURE'
    | 'EQUITY_MOVEMENTS_TO_SOCE';
  title: string;
  mandatory: boolean;
  status: ReconciliationCheckStatus;
  expectedMinor: number;
  actualMinor: number;
  differenceMinor: number;
  detail: string;
}

export interface UnmappedAccountIssue {
  accountId: string;
  code: string;
  name: string;
}

export interface CrossStatementReconciliationReport {
  isReadyForRelease: boolean;
  passedCount: number;
  failedCount: number;
  warningCount: number;
  checks: ReconciliationCheckItem[];
  unmappedAccounts: UnmappedAccountIssue[];
  missingDisclosures: string[];
}

export interface ReconciliationInput {
  trialBalance: TrialBalanceResult;
  statementPackage: FinancialStatementPackage;
  explicitMappings: readonly AccountMappingRule[];
  disclosureNotes: readonly DisclosureNoteInput[];
}

/**
 * Executes all 7 cross-statement reconciliations and completeness checks.
 * Strictly marks isReadyForRelease = false if any mandatory check fails.
 */
export function runCrossStatementReconciliation(
  input: ReconciliationInput,
): CrossStatementReconciliationReport {
  const { trialBalance, statementPackage, explicitMappings, disclosureNotes } =
    input;
  const { profitAndLoss, balanceSheet, changesInEquity, cashFlow, notes } =
    statementPackage;

  const mappedAccountIds = new Set(explicitMappings.map((m) => m.accountId));
  const unmappedAccounts: UnmappedAccountIssue[] = trialBalance.lines
    .filter((line) => !mappedAccountIds.has(line.accountId))
    .map((line) => ({
      accountId: line.accountId,
      code: line.code,
      name: line.name,
    }));

  const noteKeys = new Set(disclosureNotes.map((n) => n.noteKey.toUpperCase()));
  const missingDisclosures: string[] = [];
  if (trialBalance.lines.length > 0 && !noteKeys.has('ACCOUNTING_POLICIES')) {
    missingDisclosures.push('ACCOUNTING_POLICIES');
  }
  if (profitAndLoss.taxExpenseMinor > 0 && !noteKeys.has('TAXATION')) {
    missingDisclosures.push('TAXATION');
  }

  // 1. Trial Balance to Balance Sheet
  const tbToBsBalanced =
    trialBalance.isBalanced && balanceSheet.isBalanced;
  const tbToBsCheck: ReconciliationCheckItem = {
    code: 'TB_TO_BS',
    title: 'Trial Balance to Balance Sheet',
    mandatory: true,
    status: tbToBsBalanced ? 'PASS' : 'FAIL',
    expectedMinor: balanceSheet.totalAssetsMinor,
    actualMinor: balanceSheet.totalEquityAndLiabilitiesMinor,
    differenceMinor:
      balanceSheet.differenceMinor !== 0
        ? balanceSheet.differenceMinor
        : trialBalance.differenceMinor,
    detail: tbToBsBalanced
      ? 'Trial balance and Statement of Financial Position are balanced.'
      : 'Trial balance or Balance Sheet has a debit/credit imbalance.',
  };

  // 2. Profit & Loss to Retained Earnings / Equity
  const plToEquityDiff =
    profitAndLoss.profitForTheYearMinor - changesInEquity.profitForTheYearMinor;
  const plToEquityCheck: ReconciliationCheckItem = {
    code: 'PL_TO_EQUITY',
    title: 'Profit & Loss to Equity / Retained Earnings',
    mandatory: true,
    status: plToEquityDiff === 0 ? 'PASS' : 'FAIL',
    expectedMinor: profitAndLoss.profitForTheYearMinor,
    actualMinor: changesInEquity.profitForTheYearMinor,
    differenceMinor: plToEquityDiff,
    detail:
      plToEquityDiff === 0
        ? 'Net profit for the year matches equity roll-forward.'
        : 'Net profit does not reconcile to Statement of Changes in Equity.',
  };

  // 3. OCI to Statement of Changes in Equity
  const ociDiff = profitAndLoss.totalOciMinor - changesInEquity.ociMinor;
  const ociCheck: ReconciliationCheckItem = {
    code: 'OCI_TO_SOCE',
    title: 'Other Comprehensive Income to SoCE',
    mandatory: true,
    status: ociDiff === 0 ? 'PASS' : 'FAIL',
    expectedMinor: profitAndLoss.totalOciMinor,
    actualMinor: changesInEquity.ociMinor,
    differenceMinor: ociDiff,
    detail:
      ociDiff === 0
        ? 'Total OCI matches Statement of Changes in Equity.'
        : 'OCI total diverges from Statement of Changes in Equity.',
  };

  // 4. Cash Flow Statement to Cash & Equivalents
  const cashOnBs =
    balanceSheet.assetLines.find(
      (l) => l.category === 'BS_CASH_AND_EQUIVALENTS',
    )?.amountMinor ?? 0;
  const cashDiff = cashFlow.closingCashMinor - cashOnBs;
  const cashOk = cashFlow.isReconciled && cashDiff === 0;
  const cashCheck: ReconciliationCheckItem = {
    code: 'CASH_FLOW_TO_CASH',
    title: 'Cash Flow Statement to Cash Balances',
    mandatory: true,
    status: cashOk ? 'PASS' : 'FAIL',
    expectedMinor: cashOnBs,
    actualMinor: cashFlow.closingCashMinor,
    differenceMinor: cashDiff,
    detail: cashOk
      ? 'Opening cash + net cash flow equals Balance Sheet Cash & Equivalents.'
      : 'Cash Flow closing balance does not reconcile to Balance Sheet cash.',
  };

  // 5. PPE Schedule to Balance Sheet
  const ppeOnBs =
    balanceSheet.assetLines.find((l) => l.category === 'BS_PPE')?.amountMinor ??
    0;
  const ppeNote = notes.find((n) => n.noteKey === 'BS_PPE');
  const ppeNoteTotal = ppeNote
    ? ppeNote.accounts.reduce((acc, a) => acc + a.amountMinor, 0)
    : 0;
  const ppeDiff = ppeOnBs - ppeNoteTotal;
  const ppeCheck: ReconciliationCheckItem = {
    code: 'PPE_NOTE_TO_BS',
    title: 'PPE Schedule to Balance Sheet',
    mandatory: true,
    status: ppeDiff === 0 ? 'PASS' : 'FAIL',
    expectedMinor: ppeOnBs,
    actualMinor: ppeNoteTotal,
    differenceMinor: ppeDiff,
    detail:
      ppeDiff === 0
        ? 'PPE Note schedule matches Balance Sheet Property, Plant and Equipment.'
        : 'PPE Note schedule differs from Balance Sheet PPE.',
  };

  // 6. Tax Expense to Tax Disclosures
  const hasTaxExpense = profitAndLoss.taxExpenseMinor > 0;
  const hasTaxDisclosure = noteKeys.has('TAXATION');
  const taxCheck: ReconciliationCheckItem = {
    code: 'TAX_EXPENSE_TO_DISCLOSURE',
    title: 'Tax Expense to Tax Disclosures',
    mandatory: false,
    status: !hasTaxExpense || hasTaxDisclosure ? 'PASS' : 'WARN',
    expectedMinor: profitAndLoss.taxExpenseMinor,
    actualMinor: hasTaxDisclosure ? profitAndLoss.taxExpenseMinor : 0,
    differenceMinor: 0,
    detail:
      !hasTaxExpense || hasTaxDisclosure
        ? 'Tax expense disclosure requirements satisfied.'
        : 'Tax expense exists without a TAXATION disclosure note.',
  };

  // 7. Equity Movements to SoCE
  const equityDiff =
    changesInEquity.closingEquityMinor - balanceSheet.totalEquityMinor;
  const equityOk = changesInEquity.isReconciled && equityDiff === 0;
  const equityCheck: ReconciliationCheckItem = {
    code: 'EQUITY_MOVEMENTS_TO_SOCE',
    title: 'Equity Movements to SoCE & Balance Sheet',
    mandatory: true,
    status: equityOk ? 'PASS' : 'FAIL',
    expectedMinor: balanceSheet.totalEquityMinor,
    actualMinor: changesInEquity.closingEquityMinor,
    differenceMinor: equityDiff,
    detail: equityOk
      ? 'Opening Equity + Movements equals Closing Equity on Balance Sheet.'
      : 'Equity roll-forward does not reconcile to Balance Sheet Equity.',
  };

  const checks: ReconciliationCheckItem[] = [
    tbToBsCheck,
    plToEquityCheck,
    ociCheck,
    cashCheck,
    ppeCheck,
    taxCheck,
    equityCheck,
  ];

  const passedCount = checks.filter((c) => c.status === 'PASS').length;
  const failedCount = checks.filter((c) => c.status === 'FAIL').length;
  const warningCount = checks.filter((c) => c.status === 'WARN').length;
  const mandatoryFailed = checks.some(
    (c) => c.mandatory && c.status === 'FAIL',
  );

  return {
    isReadyForRelease: !mandatoryFailed,
    passedCount,
    failedCount,
    warningCount,
    checks,
    unmappedAccounts,
    missingDisclosures,
  };
}
