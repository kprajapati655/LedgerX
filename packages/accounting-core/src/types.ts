export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';

export type NormalBalance = 'DEBIT' | 'CREDIT';

export type AccountClassification = 'CURRENT' | 'NON_CURRENT';

export type VoucherType =
  | 'SALES'
  | 'PURCHASE'
  | 'RECEIPT'
  | 'PAYMENT'
  | 'CONTRA'
  | 'JOURNAL'
  | 'DEBIT_NOTE'
  | 'CREDIT_NOTE'
  | 'CASH'
  | 'BANK'
  | 'ADJUSTMENT'
  | 'OPENING_BALANCE'
  | 'REVERSAL';

export const NORMAL_BALANCE_BY_ACCOUNT_TYPE: Record<AccountType, NormalBalance> = {
  ASSET: 'DEBIT',
  EXPENSE: 'DEBIT',
  LIABILITY: 'CREDIT',
  EQUITY: 'CREDIT',
  INCOME: 'CREDIT',
};

export interface AccountDefinition {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalance;
  classification?: AccountClassification;
  parentAccountId?: string | null;
}
