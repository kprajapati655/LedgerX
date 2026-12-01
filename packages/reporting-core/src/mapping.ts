import type { AccountType } from '@ledgerx/accounting-core';
import type { StatementLineCategory } from './types.js';

export const CATEGORY_LABELS: Record<StatementLineCategory, string> = {
  BS_PPE: 'Property, Plant and Equipment',
  BS_CWIP: 'Capital Work-in-Progress',
  BS_INTANGIBLES: 'Intangible Assets',
  BS_INVESTMENTS: 'Investments',
  BS_FINANCIAL_ASSETS: 'Financial Assets',
  BS_DEFERRED_TAX_ASSETS: 'Deferred Tax Assets',
  BS_INVENTORIES: 'Inventories',
  BS_TRADE_RECEIVABLES: 'Trade Receivables',
  BS_CASH_AND_EQUIVALENTS: 'Cash and Cash Equivalents',
  BS_OTHER_ASSETS: 'Other Assets',
  BS_SHARE_CAPITAL: 'Share Capital',
  BS_OTHER_EQUITY: 'Other Equity & Reserves',
  BS_BORROWINGS: 'Borrowings',
  BS_LEASE_LIABILITIES: 'Lease Liabilities',
  BS_PROVISIONS: 'Provisions',
  BS_DEFERRED_TAX_LIABILITIES: 'Deferred Tax Liabilities',
  BS_TRADE_PAYABLES: 'Trade Payables',
  BS_OTHER_LIABILITIES: 'Other Liabilities',
  PL_REVENUE: 'Revenue from Operations',
  PL_OTHER_INCOME: 'Other Income',
  PL_EXPENSES: 'Operating & Other Expenses',
  PL_EMPLOYEE_BENEFITS: 'Employee Benefits Expense',
  PL_FINANCE_COSTS: 'Finance Costs',
  PL_DEPRECIATION: 'Depreciation and Amortisation',
  PL_TAX_EXPENSE: 'Tax Expense',
  OCI_RECLASSIFIABLE: 'Items that will be reclassified to Profit or Loss',
  OCI_NON_RECLASSIFIABLE: 'Items that will not be reclassified to Profit or Loss',
  OCI_TAX: 'Income tax relating to OCI',
  EQ_DIVIDENDS: 'Dividends',
};

/**
 * Infers a sensible default StatementLineCategory from AccountType, code, and name
 * when an explicit AccountMapping override has not been configured.
 */
export function inferStatementCategory(params: {
  type: AccountType;
  code: string;
  name: string;
}): StatementLineCategory {
  const nameLower = params.name.toLowerCase();

  switch (params.type) {
    case 'ASSET':
      if (nameLower.includes('cash') || nameLower.includes('bank')) {
        return 'BS_CASH_AND_EQUIVALENTS';
      }
      if (nameLower.includes('receivable') || nameLower.includes('debtor')) {
        return 'BS_TRADE_RECEIVABLES';
      }
      if (nameLower.includes('inventory') || nameLower.includes('stock')) {
        return 'BS_INVENTORIES';
      }
      if (nameLower.includes('intangible') || nameLower.includes('software')) {
        return 'BS_INTANGIBLES';
      }
      if (nameLower.includes('equipment') || nameLower.includes('ppe') || nameLower.includes('machinery') || nameLower.includes('building')) {
        return 'BS_PPE';
      }
      if (nameLower.includes('investment')) {
        return 'BS_INVESTMENTS';
      }
      return 'BS_OTHER_ASSETS';

    case 'LIABILITY':
      if (nameLower.includes('payable') || nameLower.includes('creditor')) {
        return 'BS_TRADE_PAYABLES';
      }
      if (nameLower.includes('loan') || nameLower.includes('borrowing')) {
        return 'BS_BORROWINGS';
      }
      if (nameLower.includes('lease')) {
        return 'BS_LEASE_LIABILITIES';
      }
      if (nameLower.includes('provision')) {
        return 'BS_PROVISIONS';
      }
      if (nameLower.includes('deferred tax')) {
        return 'BS_DEFERRED_TAX_LIABILITIES';
      }
      return 'BS_OTHER_LIABILITIES';

    case 'EQUITY':
      if (nameLower.includes('dividend')) {
        return 'EQ_DIVIDENDS';
      }
      if (nameLower.includes('capital')) {
        return 'BS_SHARE_CAPITAL';
      }
      return 'BS_OTHER_EQUITY';

    case 'INCOME':
      if (nameLower.includes('other income') || nameLower.includes('interest income')) {
        return 'PL_OTHER_INCOME';
      }
      return 'PL_REVENUE';

    case 'EXPENSE':
      if (nameLower.includes('depreciation') || nameLower.includes('amortisation')) {
        return 'PL_DEPRECIATION';
      }
      if (nameLower.includes('salary') || nameLower.includes('employee') || nameLower.includes('payroll')) {
        return 'PL_EMPLOYEE_BENEFITS';
      }
      if (nameLower.includes('interest') || nameLower.includes('finance cost')) {
        return 'PL_FINANCE_COSTS';
      }
      if (nameLower.includes('tax')) {
        return 'PL_TAX_EXPENSE';
      }
      return 'PL_EXPENSES';
  }
}
