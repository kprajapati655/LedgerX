export type FinancialStatementType =
  | 'BALANCE_SHEET'
  | 'PROFIT_AND_LOSS'
  | 'OTHER_COMPREHENSIVE_INCOME'
  | 'CHANGES_IN_EQUITY'
  | 'CASH_FLOW';

export type StatementLineCategory =
  // Balance Sheet — Assets
  | 'BS_PPE'
  | 'BS_CWIP'
  | 'BS_INTANGIBLES'
  | 'BS_INVESTMENTS'
  | 'BS_FINANCIAL_ASSETS'
  | 'BS_DEFERRED_TAX_ASSETS'
  | 'BS_INVENTORIES'
  | 'BS_TRADE_RECEIVABLES'
  | 'BS_CASH_AND_EQUIVALENTS'
  | 'BS_OTHER_ASSETS'
  // Balance Sheet — Equity & Liabilities
  | 'BS_SHARE_CAPITAL'
  | 'BS_OTHER_EQUITY'
  | 'BS_BORROWINGS'
  | 'BS_LEASE_LIABILITIES'
  | 'BS_PROVISIONS'
  | 'BS_DEFERRED_TAX_LIABILITIES'
  | 'BS_TRADE_PAYABLES'
  | 'BS_OTHER_LIABILITIES'
  // Profit & Loss
  | 'PL_REVENUE'
  | 'PL_OTHER_INCOME'
  | 'PL_EXPENSES'
  | 'PL_EMPLOYEE_BENEFITS'
  | 'PL_FINANCE_COSTS'
  | 'PL_DEPRECIATION'
  | 'PL_TAX_EXPENSE'
  // Other Comprehensive Income
  | 'OCI_RECLASSIFIABLE'
  | 'OCI_NON_RECLASSIFIABLE'
  | 'OCI_TAX'
  // Equity Movements
  | 'EQ_DIVIDENDS';

export interface AccountMappingRule {
  accountId: string;
  lineCategory: StatementLineCategory;
  noteNumber?: string | null;
}

export interface StatementLineItem {
  category: StatementLineCategory;
  label: string;
  noteNumber: string | null;
  amountMinor: number;
}

export interface ProfitAndLossStatement {
  revenueLines: StatementLineItem[];
  otherIncomeLines: StatementLineItem[];
  expenseLines: StatementLineItem[];
  taxLines: StatementLineItem[];
  totalRevenueMinor: number;
  totalOtherIncomeMinor: number;
  totalExpensesMinor: number;
  depreciationMinor: number;
  profitBeforeTaxMinor: number;
  taxExpenseMinor: number;
  profitForTheYearMinor: number;
  ociLines: StatementLineItem[];
  totalOciMinor: number;
  totalComprehensiveIncomeMinor: number;
}

export interface BalanceSheetStatement {
  assetLines: StatementLineItem[];
  equityLines: StatementLineItem[];
  liabilityLines: StatementLineItem[];
  totalAssetsMinor: number;
  totalEquityMinor: number;
  totalLiabilitiesMinor: number;
  totalEquityAndLiabilitiesMinor: number;
  differenceMinor: number;
  isBalanced: boolean;
}

export interface ChangesInEquityStatement {
  openingEquityMinor: number;
  shareCapitalMovementMinor: number;
  profitForTheYearMinor: number;
  ociMinor: number;
  dividendsMinor: number;
  otherMovementsMinor: number;
  closingEquityMinor: number;
  isReconciled: boolean;
}

export interface CashFlowStatement {
  method: 'INDIRECT';
  profitBeforeTaxMinor: number;
  nonCashAdjustmentsMinor: number;
  workingCapitalChangesMinor: number;
  operatingCashFlowMinor: number;
  investingCashFlowMinor: number;
  financingCashFlowMinor: number;
  netCashChangeMinor: number;
  openingCashMinor: number;
  closingCashMinor: number;
  isReconciled: boolean;
}

export interface NoteAccountDetail {
  accountId: string;
  code: string;
  name: string;
  amountMinor: number;
}

export interface NoteScheduleItem {
  noteKey: string;
  title: string;
  narrative: string | null;
  totalMinor: number;
  accounts: NoteAccountDetail[];
}

export interface FinancialStatementPackage {
  profitAndLoss: ProfitAndLossStatement;
  balanceSheet: BalanceSheetStatement;
  changesInEquity: ChangesInEquityStatement;
  cashFlow: CashFlowStatement;
  notes: NoteScheduleItem[];
}
