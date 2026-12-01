import type { TrialBalanceLine, TrialBalanceResult } from '@ledgerx/accounting-core';

export const IFRS_18_EFFECTIVE_DATE = '2027-01-01';

export type Ifrs18Category =
  | 'OPERATING'
  | 'INVESTING'
  | 'FINANCING'
  | 'INCOME_TAXES'
  | 'DISCONTINUED_OPERATIONS';

export type Ifrs18ComparableSubtotal =
  | 'OPERATING_PROFIT'
  | 'PROFIT_BEFORE_FINANCING_AND_TAX'
  | 'PROFIT_FOR_THE_YEAR';

export type Ifrs18ApplicabilityStatus =
  | 'MANDATORY'
  | 'EARLY_APPLICATION'
  | 'IAS_1_APPLICABLE';

export interface Ifrs18ApplicabilityResult {
  effectiveDate: string;
  periodStartDate: string;
  earlyApplication: boolean;
  status: Ifrs18ApplicabilityStatus;
  explanation: string;
}

export interface Ifrs18AccountClassificationRule {
  accountId: string;
  category: Ifrs18Category;
  disaggregationGroup?: string | null;
}

export interface Ifrs18MpmAdjustment {
  label: string;
  amountMinor: number;
  taxEffectMinor: number;
  nciEffectMinor: number;
}

export interface Ifrs18MpmDefinition {
  id: string;
  name: string;
  comparableSubtotal: Ifrs18ComparableSubtotal;
  adjustments: readonly Ifrs18MpmAdjustment[];
}

export interface Ifrs18MpmReconciliation {
  id: string;
  name: string;
  comparableSubtotal: Ifrs18ComparableSubtotal;
  comparableSubtotalMinor: number;
  adjustments: readonly Ifrs18MpmAdjustment[];
  totalAdjustmentsMinor: number;
  mpmAmountMinor: number;
}

export interface Ifrs18LineItem {
  accountId: string;
  code: string;
  name: string;
  category: Ifrs18Category;
  disaggregationGroup: string;
  netAmountMinor: number; // positive = income/gain, negative = expense/loss
}

export interface Ifrs18AggregatedGroup {
  category: Ifrs18Category;
  groupName: string;
  netAmountMinor: number;
  items: Ifrs18LineItem[];
}

export interface Ifrs18StatementPackage {
  applicability: Ifrs18ApplicabilityResult;
  operatingItems: Ifrs18LineItem[];
  investingItems: Ifrs18LineItem[];
  financingItems: Ifrs18LineItem[];
  incomeTaxItems: Ifrs18LineItem[];
  discontinuedItems: Ifrs18LineItem[];
  aggregatedGroups: Ifrs18AggregatedGroup[];
  operatingProfitMinor: number;
  investingNetMinor: number;
  profitBeforeFinancingAndIncomeTaxesMinor: number;
  financingNetMinor: number;
  profitBeforeTaxMinor: number;
  incomeTaxNetMinor: number;
  profitFromContinuingOperationsMinor: number;
  discontinuedNetMinor: number;
  profitForTheYearMinor: number;
  mpmReconciliations: Ifrs18MpmReconciliation[];
}

export function evaluateIfrs18Applicability(params: {
  periodStartDate: string;
  earlyApplication: boolean;
}): Ifrs18ApplicabilityResult {
  const { periodStartDate, earlyApplication } = params;

  if (periodStartDate >= IFRS_18_EFFECTIVE_DATE) {
    return {
      effectiveDate: IFRS_18_EFFECTIVE_DATE,
      periodStartDate,
      earlyApplication,
      status: 'MANDATORY',
      explanation: `IFRS 18 is mandatory for annual reporting periods beginning on or after ${IFRS_18_EFFECTIVE_DATE}.`,
    };
  }

  if (earlyApplication) {
    return {
      effectiveDate: IFRS_18_EFFECTIVE_DATE,
      periodStartDate,
      earlyApplication,
      status: 'EARLY_APPLICATION',
      explanation: `Early application elected prior to ${IFRS_18_EFFECTIVE_DATE}; disclose early adoption per IFRS 18.C1.`,
    };
  }

  return {
    effectiveDate: IFRS_18_EFFECTIVE_DATE,
    periodStartDate,
    earlyApplication,
    status: 'IAS_1_APPLICABLE',
    explanation: `Period starts before ${IFRS_18_EFFECTIVE_DATE} without early application; IAS 1 remains primary unless early adoption is elected.`,
  };
}

export function inferIfrs18Category(line: TrialBalanceLine): {
  category: Ifrs18Category;
  disaggregationGroup: string;
} {
  const lower = line.name.toLowerCase();

  if (lower.includes('discontinued')) {
    return {
      category: 'DISCONTINUED_OPERATIONS',
      disaggregationGroup: 'Discontinued Operations',
    };
  }
  if (lower.includes('tax')) {
    return {
      category: 'INCOME_TAXES',
      disaggregationGroup: 'Income Tax Expense',
    };
  }
  if (lower.includes('interest expense') || lower.includes('finance cost') || lower.includes('borrowing')) {
    return {
      category: 'FINANCING',
      disaggregationGroup: 'Financing Income and Expenses',
    };
  }
  if (
    lower.includes('investment income') ||
    lower.includes('dividend income') ||
    lower.includes('interest income') ||
    lower.includes('associate')
  ) {
    return {
      category: 'INVESTING',
      disaggregationGroup: 'Investing Income and Expenses',
    };
  }

  return {
    category: 'OPERATING',
    disaggregationGroup:
      line.type === 'INCOME' ? 'Operating Revenue & Income' : 'Operating Expenses',
  };
}

function sumIfrs18Items(items: readonly Ifrs18LineItem[]): number {
  return items.reduce((acc, item) => acc + item.netAmountMinor, 0);
}

/**
 * Generates an IFRS 18 Statement of Profit or Loss with the 5 mandatory categories,
 * Operating Profit, Profit Before Financing and Income Taxes, Disaggregation groups,
 * and MPM reconciliations.
 */
export function buildIfrs18Statement(params: {
  trialBalance: TrialBalanceResult;
  periodStartDate: string;
  earlyApplication: boolean;
  classifications?: readonly Ifrs18AccountClassificationRule[];
  mpms?: readonly Ifrs18MpmDefinition[];
}): Ifrs18StatementPackage {
  const {
    trialBalance,
    periodStartDate,
    earlyApplication,
    classifications = [],
    mpms = [],
  } = params;

  const applicability = evaluateIfrs18Applicability({
    periodStartDate,
    earlyApplication,
  });

  const classMap = new Map(classifications.map((c) => [c.accountId, c]));

  const plLines = trialBalance.lines.filter(
    (l) => l.type === 'INCOME' || l.type === 'EXPENSE',
  );

  const items: Ifrs18LineItem[] = plLines.map((line) => {
    const override = classMap.get(line.accountId);
    const inferred = inferIfrs18Category(line);
    const category = override?.category ?? inferred.category;
    const disaggregationGroup =
      override?.disaggregationGroup?.trim() || inferred.disaggregationGroup;

    // Income (credit net) is positive; Expense (debit net) is negative
    const netAmountMinor = line.closingCreditMinor - line.closingDebitMinor;

    return {
      accountId: line.accountId,
      code: line.code,
      name: line.name,
      category,
      disaggregationGroup,
      netAmountMinor,
    };
  });

  const operatingItems = items.filter((i) => i.category === 'OPERATING');
  const investingItems = items.filter((i) => i.category === 'INVESTING');
  const financingItems = items.filter((i) => i.category === 'FINANCING');
  const incomeTaxItems = items.filter((i) => i.category === 'INCOME_TAXES');
  const discontinuedItems = items.filter(
    (i) => i.category === 'DISCONTINUED_OPERATIONS',
  );

  const operatingProfitMinor = sumIfrs18Items(operatingItems);
  const investingNetMinor = sumIfrs18Items(investingItems);
  const profitBeforeFinancingAndIncomeTaxesMinor =
    operatingProfitMinor + investingNetMinor;
  const financingNetMinor = sumIfrs18Items(financingItems);
  const profitBeforeTaxMinor =
    profitBeforeFinancingAndIncomeTaxesMinor + financingNetMinor;
  const incomeTaxNetMinor = sumIfrs18Items(incomeTaxItems);
  const profitFromContinuingOperationsMinor =
    profitBeforeTaxMinor + incomeTaxNetMinor;
  const discontinuedNetMinor = sumIfrs18Items(discontinuedItems);
  const profitForTheYearMinor =
    profitFromContinuingOperationsMinor + discontinuedNetMinor;

  const groupMap = new Map<string, Ifrs18AggregatedGroup>();
  for (const item of items) {
    const key = `${item.category}::${item.disaggregationGroup}`;
    const existing = groupMap.get(key);
    if (existing) {
      existing.netAmountMinor += item.netAmountMinor;
      existing.items.push(item);
    } else {
      groupMap.set(key, {
        category: item.category,
        groupName: item.disaggregationGroup,
        netAmountMinor: item.netAmountMinor,
        items: [item],
      });
    }
  }

  const subtotalLookup: Record<Ifrs18ComparableSubtotal, number> = {
    OPERATING_PROFIT: operatingProfitMinor,
    PROFIT_BEFORE_FINANCING_AND_TAX: profitBeforeFinancingAndIncomeTaxesMinor,
    PROFIT_FOR_THE_YEAR: profitForTheYearMinor,
  };

  const mpmReconciliations: Ifrs18MpmReconciliation[] = mpms.map((mpm) => {
    const comparableSubtotalMinor = subtotalLookup[mpm.comparableSubtotal];
    const totalAdjustmentsMinor = mpm.adjustments.reduce(
      (acc, a) => acc + a.amountMinor,
      0,
    );
    return {
      id: mpm.id,
      name: mpm.name,
      comparableSubtotal: mpm.comparableSubtotal,
      comparableSubtotalMinor,
      adjustments: mpm.adjustments,
      totalAdjustmentsMinor,
      mpmAmountMinor: comparableSubtotalMinor + totalAdjustmentsMinor,
    };
  });

  return {
    applicability,
    operatingItems,
    investingItems,
    financingItems,
    incomeTaxItems,
    discontinuedItems,
    aggregatedGroups: Array.from(groupMap.values()),
    operatingProfitMinor,
    investingNetMinor,
    profitBeforeFinancingAndIncomeTaxesMinor,
    financingNetMinor,
    profitBeforeTaxMinor,
    incomeTaxNetMinor,
    profitFromContinuingOperationsMinor,
    discontinuedNetMinor,
    profitForTheYearMinor,
    mpmReconciliations,
  };
}
