import type { TrialBalanceLine, TrialBalanceResult } from '@ledgerx/accounting-core';
import { CATEGORY_LABELS, inferStatementCategory } from './mapping.js';
import type {
  AccountMappingRule,
  BalanceSheetStatement,
  CashFlowStatement,
  ChangesInEquityStatement,
  FinancialStatementPackage,
  NoteAccountDetail,
  NoteScheduleItem,
  ProfitAndLossStatement,
  StatementLineCategory,
  StatementLineItem,
} from './types.js';

export interface DisclosureNoteInput {
  noteKey: string;
  title: string;
  content: string;
}

interface ResolvedAccountBalance {
  line: TrialBalanceLine;
  category: StatementLineCategory;
  noteNumber: string | null;
  /** Signed balance in natural direction for the category */
  closingNetDebitMinor: number; // closingDebit - closingCredit
  openingNetDebitMinor: number; // openingDebit - openingCredit
  periodNetDebitMinor: number; // periodDebit - periodCredit
}

function groupByCategories(
  resolved: readonly ResolvedAccountBalance[],
  categories: readonly StatementLineCategory[],
  signFlip = false,
): StatementLineItem[] {
  const byCategory = new Map<
    StatementLineCategory,
    { amountMinor: number; noteNumber: string | null }
  >();

  for (const item of resolved) {
    if (!categories.includes(item.category)) continue;
    const raw = signFlip ? -item.closingNetDebitMinor : item.closingNetDebitMinor;
    const existing = byCategory.get(item.category);
    byCategory.set(item.category, {
      amountMinor: (existing?.amountMinor ?? 0) + raw,
      noteNumber: existing?.noteNumber ?? item.noteNumber,
    });
  }

  return categories
    .filter((cat) => byCategory.has(cat))
    .map((cat) => {
      const entry = byCategory.get(cat)!;
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        noteNumber: entry.noteNumber,
        amountMinor: entry.amountMinor,
      };
    });
}

function sumLineItems(items: readonly StatementLineItem[]): number {
  return items.reduce((acc, item) => acc + item.amountMinor, 0);
}

const ASSET_CATEGORIES: readonly StatementLineCategory[] = [
  'BS_PPE',
  'BS_CWIP',
  'BS_INTANGIBLES',
  'BS_INVESTMENTS',
  'BS_FINANCIAL_ASSETS',
  'BS_DEFERRED_TAX_ASSETS',
  'BS_INVENTORIES',
  'BS_TRADE_RECEIVABLES',
  'BS_CASH_AND_EQUIVALENTS',
  'BS_OTHER_ASSETS',
];

const LIABILITY_CATEGORIES: readonly StatementLineCategory[] = [
  'BS_BORROWINGS',
  'BS_LEASE_LIABILITIES',
  'BS_PROVISIONS',
  'BS_DEFERRED_TAX_LIABILITIES',
  'BS_TRADE_PAYABLES',
  'BS_OTHER_LIABILITIES',
];

const EQUITY_CATEGORIES: readonly StatementLineCategory[] = [
  'BS_SHARE_CAPITAL',
  'BS_OTHER_EQUITY',
];

const REVENUE_CATEGORIES: readonly StatementLineCategory[] = ['PL_REVENUE'];
const OTHER_INCOME_CATEGORIES: readonly StatementLineCategory[] = ['PL_OTHER_INCOME'];
const EXPENSE_CATEGORIES: readonly StatementLineCategory[] = [
  'PL_EXPENSES',
  'PL_EMPLOYEE_BENEFITS',
  'PL_FINANCE_COSTS',
  'PL_DEPRECIATION',
];
const TAX_CATEGORIES: readonly StatementLineCategory[] = ['PL_TAX_EXPENSE'];
const OCI_CATEGORIES: readonly StatementLineCategory[] = [
  'OCI_RECLASSIFIABLE',
  'OCI_NON_RECLASSIFIABLE',
  'OCI_TAX',
];

/**
 * Builds the complete 5-statement + Notes to Accounts Financial Statement Studio package
 * from a TrialBalanceResult using exact integer minor units.
 */
export function buildFinancialStatementPackage(
  trialBalance: TrialBalanceResult,
  mappingRules: readonly AccountMappingRule[] = [],
  disclosureNotes: readonly DisclosureNoteInput[] = [],
): FinancialStatementPackage {
  const ruleMap = new Map(mappingRules.map((r) => [r.accountId, r]));

  const resolved: ResolvedAccountBalance[] = trialBalance.lines.map((line) => {
    const rule = ruleMap.get(line.accountId);
    const category =
      rule?.lineCategory ??
      inferStatementCategory({
        type: line.type,
        code: line.code,
        name: line.name,
      });

    return {
      line,
      category,
      noteNumber: rule?.noteNumber ?? null,
      closingNetDebitMinor: line.closingDebitMinor - line.closingCreditMinor,
      openingNetDebitMinor: line.openingDebitMinor - line.openingCreditMinor,
      periodNetDebitMinor: line.periodDebitMinor - line.periodCreditMinor,
    };
  });

  // 1. Profit & Loss + OCI
  const revenueLines = groupByCategories(resolved, REVENUE_CATEGORIES, true);
  const otherIncomeLines = groupByCategories(resolved, OTHER_INCOME_CATEGORIES, true);
  const expenseLines = groupByCategories(resolved, EXPENSE_CATEGORIES, false);
  const taxLines = groupByCategories(resolved, TAX_CATEGORIES, false);
  const ociLines = groupByCategories(resolved, OCI_CATEGORIES, true);

  const totalRevenueMinor = sumLineItems(revenueLines);
  const totalOtherIncomeMinor = sumLineItems(otherIncomeLines);
  const totalExpensesMinor = sumLineItems(expenseLines);
  const depreciationMinor =
    expenseLines.find((l) => l.category === 'PL_DEPRECIATION')?.amountMinor ?? 0;
  const profitBeforeTaxMinor =
    totalRevenueMinor + totalOtherIncomeMinor - totalExpensesMinor;
  const taxExpenseMinor = sumLineItems(taxLines);
  const profitForTheYearMinor = profitBeforeTaxMinor - taxExpenseMinor;
  const totalOciMinor = sumLineItems(ociLines);
  const totalComprehensiveIncomeMinor = profitForTheYearMinor + totalOciMinor;

  const profitAndLoss: ProfitAndLossStatement = {
    revenueLines,
    otherIncomeLines,
    expenseLines,
    taxLines,
    totalRevenueMinor,
    totalOtherIncomeMinor,
    totalExpensesMinor,
    depreciationMinor,
    profitBeforeTaxMinor,
    taxExpenseMinor,
    profitForTheYearMinor,
    ociLines,
    totalOciMinor,
    totalComprehensiveIncomeMinor,
  };

  // 2. Balance Sheet (Statement of Financial Position)
  const assetLines = groupByCategories(resolved, ASSET_CATEGORIES, false);
  const baseEquityLines = groupByCategories(resolved, EQUITY_CATEGORIES, true);
  const dividendLines = groupByCategories(resolved, ['EQ_DIVIDENDS'], false);
  const dividendsMinor = sumLineItems(dividendLines);

  const equityLines: StatementLineItem[] = [
    ...baseEquityLines,
    {
      category: 'BS_OTHER_EQUITY',
      label: 'Current Period Profit / (Loss) & OCI',
      noteNumber: null,
      amountMinor: totalComprehensiveIncomeMinor - dividendsMinor,
    },
  ];
  const liabilityLines = groupByCategories(resolved, LIABILITY_CATEGORIES, true);

  const totalAssetsMinor = sumLineItems(assetLines);
  const totalEquityMinor = sumLineItems(equityLines);
  const totalLiabilitiesMinor = sumLineItems(liabilityLines);
  const totalEquityAndLiabilitiesMinor = totalEquityMinor + totalLiabilitiesMinor;
  const differenceMinor = totalAssetsMinor - totalEquityAndLiabilitiesMinor;

  const balanceSheet: BalanceSheetStatement = {
    assetLines,
    equityLines,
    liabilityLines,
    totalAssetsMinor,
    totalEquityMinor,
    totalLiabilitiesMinor,
    totalEquityAndLiabilitiesMinor,
    differenceMinor,
    isBalanced: differenceMinor === 0,
  };

  // 3. Statement of Changes in Equity
  const openingEquityMinor = resolved
    .filter((r) => EQUITY_CATEGORIES.includes(r.category))
    .reduce((acc, r) => acc - r.openingNetDebitMinor, 0);

  const shareCapitalMovementMinor = resolved
    .filter((r) => r.category === 'BS_SHARE_CAPITAL')
    .reduce((acc, r) => acc - r.periodNetDebitMinor, 0);

  const otherMovementsMinor = resolved
    .filter((r) => r.category === 'BS_OTHER_EQUITY')
    .reduce((acc, r) => acc - r.periodNetDebitMinor, 0);

  const closingEquityMinor =
    openingEquityMinor +
    shareCapitalMovementMinor +
    profitForTheYearMinor +
    totalOciMinor -
    dividendsMinor +
    otherMovementsMinor;

  const changesInEquity: ChangesInEquityStatement = {
    openingEquityMinor,
    shareCapitalMovementMinor,
    profitForTheYearMinor,
    ociMinor: totalOciMinor,
    dividendsMinor,
    otherMovementsMinor,
    closingEquityMinor,
    isReconciled: closingEquityMinor === totalEquityMinor,
  };

  // 4. Cash Flow Statement (Indirect Method)
  const cashAccounts = resolved.filter(
    (r) => r.category === 'BS_CASH_AND_EQUIVALENTS',
  );
  const openingCashMinor = cashAccounts.reduce(
    (acc, r) => acc + r.openingNetDebitMinor,
    0,
  );
  const closingCashMinor = cashAccounts.reduce(
    (acc, r) => acc + r.closingNetDebitMinor,
    0,
  );

  const workingCapitalCategories: readonly StatementLineCategory[] = [
    'BS_TRADE_RECEIVABLES',
    'BS_INVENTORIES',
    'BS_OTHER_ASSETS',
    'BS_TRADE_PAYABLES',
    'BS_OTHER_LIABILITIES',
    'BS_PROVISIONS',
  ];
  const investingCategories: readonly StatementLineCategory[] = [
    'BS_PPE',
    'BS_CWIP',
    'BS_INTANGIBLES',
    'BS_INVESTMENTS',
    'BS_FINANCIAL_ASSETS',
  ];
  const financingCategories: readonly StatementLineCategory[] = [
    'BS_BORROWINGS',
    'BS_LEASE_LIABILITIES',
    'BS_SHARE_CAPITAL',
    'BS_OTHER_EQUITY',
    'EQ_DIVIDENDS',
  ];

  // Increase in asset (positive periodNetDebit) = cash outflow (negative cash impact)
  // Increase in liability (negative periodNetDebit) = cash inflow (positive cash impact)
  const workingCapitalChangesMinor = resolved
    .filter((r) => workingCapitalCategories.includes(r.category))
    .reduce((acc, r) => acc - r.periodNetDebitMinor, 0);

  const operatingCashFlowMinor =
    profitBeforeTaxMinor -
    taxExpenseMinor +
    depreciationMinor +
    workingCapitalChangesMinor;

  const investingCashFlowMinor =
    resolved
      .filter((r) => investingCategories.includes(r.category))
      .reduce((acc, r) => acc - r.periodNetDebitMinor, 0) - depreciationMinor;

  const financingCashFlowMinor = resolved
    .filter((r) => financingCategories.includes(r.category))
    .reduce((acc, r) => acc - r.periodNetDebitMinor, 0);

  const netCashChangeMinor =
    operatingCashFlowMinor + investingCashFlowMinor + financingCashFlowMinor;

  const cashFlow: CashFlowStatement = {
    method: 'INDIRECT',
    profitBeforeTaxMinor,
    nonCashAdjustmentsMinor: depreciationMinor,
    workingCapitalChangesMinor,
    operatingCashFlowMinor,
    investingCashFlowMinor,
    financingCashFlowMinor,
    netCashChangeMinor,
    openingCashMinor,
    closingCashMinor,
    isReconciled: openingCashMinor + netCashChangeMinor === closingCashMinor,
  };

  // 5. Notes to Accounts
  const notesByCategory = new Map<StatementLineCategory, NoteAccountDetail[]>();
  for (const item of resolved) {
    const list = notesByCategory.get(item.category) ?? [];
    list.push({
      accountId: item.line.accountId,
      code: item.line.code,
      name: item.line.name,
      amountMinor: Math.abs(item.closingNetDebitMinor),
    });
    notesByCategory.set(item.category, list);
  }

  const narrativeMap = new Map(
    disclosureNotes.map((n) => [n.noteKey, n]),
  );

  const notes: NoteScheduleItem[] = [];
  for (const note of disclosureNotes) {
    notes.push({
      noteKey: note.noteKey,
      title: note.title,
      narrative: note.content,
      totalMinor: 0,
      accounts: [],
    });
  }

  for (const [category, accounts] of notesByCategory.entries()) {
    if (narrativeMap.has(category)) continue;
    notes.push({
      noteKey: category,
      title: CATEGORY_LABELS[category],
      narrative: null,
      totalMinor: accounts.reduce((acc, a) => acc + a.amountMinor, 0),
      accounts,
    });
  }

  return {
    profitAndLoss,
    balanceSheet,
    changesInEquity,
    cashFlow,
    notes,
  };
}
