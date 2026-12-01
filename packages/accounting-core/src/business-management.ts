export type StockValuationMethod = 'FIFO' | 'WEIGHTED_AVERAGE';

export interface StockMovementInput {
  type: 'IN' | 'OUT';
  quantity: number;
  unitCostMinor?: number;
}

export interface StockValuationResult {
  method: StockValuationMethod;
  closingQty: number;
  closingValueMinor: number;
  cogsMinor: number;
  averageUnitCostMinor: number;
}

export function computeStockValuation(
  method: StockValuationMethod,
  movements: readonly StockMovementInput[],
): StockValuationResult {
  if (method === 'FIFO') {
    const layers: Array<{ qty: number; unitCostMinor: number }> = [];
    let cogsMinor = 0;

    for (const m of movements) {
      if (m.type === 'IN') {
        layers.push({
          qty: Math.max(0, m.quantity),
          unitCostMinor: Math.max(0, Math.round(m.unitCostMinor ?? 0)),
        });
      } else {
        let remaining = Math.max(0, m.quantity);
        while (remaining > 0 && layers.length > 0) {
          const head = layers[0]!;
          const take = Math.min(remaining, head.qty);
          cogsMinor += take * head.unitCostMinor;
          head.qty -= take;
          remaining -= take;
          if (head.qty === 0) {
            layers.shift();
          }
        }
      }
    }

    const closingQty = layers.reduce((acc, l) => acc + l.qty, 0);
    const closingValueMinor = layers.reduce(
      (acc, l) => acc + l.qty * l.unitCostMinor,
      0,
    );
    const averageUnitCostMinor =
      closingQty > 0 ? Math.round(closingValueMinor / closingQty) : 0;

    return {
      method,
      closingQty,
      closingValueMinor,
      cogsMinor,
      averageUnitCostMinor,
    };
  }

  // WEIGHTED_AVERAGE
  let qtyOnHand = 0;
  let valueOnHand = 0;
  let cogsMinor = 0;

  for (const m of movements) {
    if (m.type === 'IN') {
      const q = Math.max(0, m.quantity);
      const c = Math.max(0, Math.round(m.unitCostMinor ?? 0));
      qtyOnHand += q;
      valueOnHand += q * c;
    } else {
      const q = Math.min(qtyOnHand, Math.max(0, m.quantity));
      const avg = qtyOnHand > 0 ? valueOnHand / qtyOnHand : 0;
      const issueVal = Math.round(q * avg);
      cogsMinor += issueVal;
      qtyOnHand -= q;
      valueOnHand = Math.max(0, valueOnHand - issueVal);
    }
  }

  const averageUnitCostMinor =
    qtyOnHand > 0 ? Math.round(valueOnHand / qtyOnHand) : 0;

  return {
    method,
    closingQty: qtyOnHand,
    closingValueMinor: valueOnHand,
    cogsMinor,
    averageUnitCostMinor,
  };
}

export interface AgingItemInput {
  outstandingMinor: number;
  ageDays: number;
}

export interface AgingBucketsSummary {
  bucket0To30Minor: number;
  bucket31To60Minor: number;
  bucket61To90Minor: number;
  bucket90PlusMinor: number;
  totalOutstandingMinor: number;
}

export function computePartyAging(
  items: readonly AgingItemInput[],
): AgingBucketsSummary {
  let bucket0To30Minor = 0;
  let bucket31To60Minor = 0;
  let bucket61To90Minor = 0;
  let bucket90PlusMinor = 0;

  for (const item of items) {
    const amt = Math.max(0, item.outstandingMinor);
    if (item.ageDays <= 30) bucket0To30Minor += amt;
    else if (item.ageDays <= 60) bucket31To60Minor += amt;
    else if (item.ageDays <= 90) bucket61To90Minor += amt;
    else bucket90PlusMinor += amt;
  }

  return {
    bucket0To30Minor,
    bucket31To60Minor,
    bucket61To90Minor,
    bucket90PlusMinor,
    totalOutstandingMinor:
      bucket0To30Minor +
      bucket31To60Minor +
      bucket61To90Minor +
      bucket90PlusMinor,
  };
}

export type BusinessOperationKind =
  | 'SALE'
  | 'PURCHASE'
  | 'RECEIPT'
  | 'PAYMENT'
  | 'PAYROLL'
  | 'FIXED_ASSET_ACQUISITION';

export interface BusinessVoucherLineDraft {
  side: 'DEBIT' | 'CREDIT';
  preferredAccountKeywords: readonly string[];
  fallbackAccountType: 'ASSET' | 'LIABILITY' | 'INCOME' | 'EXPENSE';
  amountMinor: number;
  description: string;
}

export function buildBusinessVoucherDraft(params: {
  operation: BusinessOperationKind;
  amountMinor: number;
  narration: string;
}): BusinessVoucherLineDraft[] {
  const amt = Math.max(0, Math.round(params.amountMinor));

  switch (params.operation) {
    case 'SALE':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['RECEIVABLE', 'DEBTOR', 'CASH', 'BANK'],
          fallbackAccountType: 'ASSET',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['SALES', 'REVENUE', 'INCOME'],
          fallbackAccountType: 'INCOME',
          amountMinor: amt,
          description: params.narration,
        },
      ];
    case 'PURCHASE':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['INVENTORY', 'PURCHASE', 'STOCK'],
          fallbackAccountType: 'EXPENSE',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['PAYABLE', 'CREDITOR'],
          fallbackAccountType: 'LIABILITY',
          amountMinor: amt,
          description: params.narration,
        },
      ];
    case 'RECEIPT':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['BANK', 'CASH'],
          fallbackAccountType: 'ASSET',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['RECEIVABLE', 'DEBTOR'],
          fallbackAccountType: 'ASSET',
          amountMinor: amt,
          description: params.narration,
        },
      ];
    case 'PAYMENT':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['PAYABLE', 'CREDITOR'],
          fallbackAccountType: 'LIABILITY',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['BANK', 'CASH'],
          fallbackAccountType: 'ASSET',
          amountMinor: amt,
          description: params.narration,
        },
      ];
    case 'PAYROLL':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['PAYROLL', 'SALARY', 'WAGES'],
          fallbackAccountType: 'EXPENSE',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['BANK', 'CASH', 'PAYABLE'],
          fallbackAccountType: 'LIABILITY',
          amountMinor: amt,
          description: params.narration,
        },
      ];
    case 'FIXED_ASSET_ACQUISITION':
      return [
        {
          side: 'DEBIT',
          preferredAccountKeywords: ['FIXED', 'PROPERTY', 'EQUIPMENT', 'ASSET'],
          fallbackAccountType: 'ASSET',
          amountMinor: amt,
          description: params.narration,
        },
        {
          side: 'CREDIT',
          preferredAccountKeywords: ['BANK', 'CASH', 'PAYABLE'],
          fallbackAccountType: 'LIABILITY',
          amountMinor: amt,
          description: params.narration,
        },
      ];
  }
}
