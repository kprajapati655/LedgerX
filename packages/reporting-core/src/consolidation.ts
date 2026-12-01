export type ConsolidationMethod = 'FULL' | 'EQUITY' | 'PROPORTIONATE';

export type EliminationType =
  | 'INTERCOMPANY_REVENUE_EXPENSE'
  | 'INTERCOMPANY_RECEIVABLE_PAYABLE'
  | 'INTERCOMPANY_DIVIDEND'
  | 'UNREALIZED_INVENTORY_PROFIT';

export type SupportedLocaleCode =
  | 'en-IN'
  | 'en-US'
  | 'en-GB'
  | 'hi-IN'
  | 'de-DE'
  | 'ja-JP';

export interface LocalizedUiLabels {
  reportTitle: string;
  assets: string;
  liabilities: string;
  equity: string;
  revenue: string;
  expenses: string;
  eliminations: string;
  nci: string;
}

export const GLOBAL_LOCALE_LABELS: Record<
  SupportedLocaleCode,
  LocalizedUiLabels
> = {
  'en-IN': {
    reportTitle: 'Consolidated Group Financial Report',
    assets: 'Total Assets',
    liabilities: 'Total Liabilities',
    equity: 'Group Equity',
    revenue: 'Consolidated Revenue',
    expenses: 'Consolidated Expenses',
    eliminations: 'Intercompany Eliminations',
    nci: 'Non-Controlling Interest (NCI)',
  },
  'en-US': {
    reportTitle: 'Consolidated Group Financial Statements',
    assets: 'Total Assets',
    liabilities: 'Total Liabilities',
    equity: 'Stockholders Equity',
    revenue: 'Total Revenue',
    expenses: 'Total Expenses',
    eliminations: 'Intercompany Eliminations',
    nci: 'Noncontrolling Interest',
  },
  'en-GB': {
    reportTitle: 'Consolidated Group Accounts',
    assets: 'Total Assets',
    liabilities: 'Total Liabilities',
    equity: 'Total Equity',
    revenue: 'Group Turnover',
    expenses: 'Group Expenses',
    eliminations: 'Intercompany Eliminations',
    nci: 'Non-Controlling Interest',
  },
  'hi-IN': {
    reportTitle: 'समेकित समूह वित्तीय विवरण',
    assets: 'कुल संपत्ति',
    liabilities: 'कुल देनदारियां',
    equity: 'समूह इक्विटी',
    revenue: 'समेकित राजस्व',
    expenses: 'समेकित व्यय',
    eliminations: 'अंतर-कंपनी समायोजन',
    nci: 'गैर-नियंत्रक हित (NCI)',
  },
  'de-DE': {
    reportTitle: 'Konzernabschluss',
    assets: 'Bilanzsumme Aktiva',
    liabilities: 'Verbindlichkeiten',
    equity: 'Eigenkapital',
    revenue: 'Konzernumsatz',
    expenses: 'Konzernaufwendungen',
    eliminations: 'Konzerninterne Eliminierungen',
    nci: 'Minderheitsanteile',
  },
  'ja-JP': {
    reportTitle: '連結財務諸表',
    assets: '総資産',
    liabilities: '負債合計',
    equity: '純資産',
    revenue: '連結売上高',
    expenses: '連結費用',
    eliminations: '内部取引消去',
    nci: '非支配株主持分',
  },
};

export function formatLocalizedDate(
  isoDate: string,
  locale: SupportedLocaleCode | string,
): string {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  switch (locale) {
    case 'en-US':
      return `${month}/${day}/${year}`;
    case 'de-DE':
      return `${day}.${month}.${year}`;
    case 'ja-JP':
      return `${year}/${month}/${day}`;
    case 'en-IN':
    case 'en-GB':
    case 'hi-IN':
      return `${day}/${month}/${year}`;
    default:
      return `${year}-${month}-${day}`;
  }
}

export function translateAmountMinor(
  amountMinor: number,
  rate: number,
): number {
  return Math.round(amountMinor * rate);
}

export interface SubsidiaryInput {
  entityId: string;
  entityName: string;
  accountingFramework: string;
  legalJurisdiction: string;
  baseCurrency: string;
  branchCount: number;
  ownershipPctBps: number; // 10000 = 100%
  consolidationMethod: ConsolidationMethod;
  closingRate: number;
  averageRate: number;
  assetsMinor: number;
  liabilitiesMinor: number;
  equityMinor: number;
  revenueMinor: number;
  expensesMinor: number;
}

export interface IntercompanyEliminationInput {
  eliminationType: EliminationType;
  amountMinorInReportingCurrency: number;
  eliminated: boolean;
}

export interface ConsolidatedSubsidiaryBreakdown {
  entityId: string;
  entityName: string;
  accountingFramework: string;
  legalJurisdiction: string;
  baseCurrency: string;
  branchCount: number;
  ownershipPctBps: number;
  consolidationMethod: ConsolidationMethod;
  translatedAssetsMinor: number;
  translatedLiabilitiesMinor: number;
  translatedEquityMinor: number;
  translatedRevenueMinor: number;
  translatedExpensesMinor: number;
  fctrMinor: number;
  nciMinor: number;
}

export interface ConsolidatedGroupResult {
  reportingCurrency: string;
  totalAssetsMinor: number;
  totalLiabilitiesMinor: number;
  totalEquityMinor: number;
  totalRevenueMinor: number;
  totalExpensesMinor: number;
  netIncomeMinor: number;
  totalNciMinor: number;
  totalFctrMinor: number;
  eliminatedRevenueExpenseMinor: number;
  eliminatedAssetLiabilityMinor: number;
  subsidiaries: ConsolidatedSubsidiaryBreakdown[];
}

export function buildConsolidatedGroupReport(params: {
  reportingCurrency: string;
  subsidiaries: readonly SubsidiaryInput[];
  intercompany: readonly IntercompanyEliminationInput[];
}): ConsolidatedGroupResult {
  let totalAssetsMinor = 0;
  let totalLiabilitiesMinor = 0;
  let totalEquityMinor = 0;
  let totalRevenueMinor = 0;
  let totalExpensesMinor = 0;
  let totalNciMinor = 0;
  let totalFctrMinor = 0;

  const subsidiaries: ConsolidatedSubsidiaryBreakdown[] = [];

  for (const sub of params.subsidiaries) {
    const shareFactor =
      sub.consolidationMethod === 'PROPORTIONATE'
        ? sub.ownershipPctBps / 10000
        : sub.consolidationMethod === 'FULL'
          ? 1
          : 0;

    const translatedAssetsMinor = translateAmountMinor(
      Math.round(sub.assetsMinor * shareFactor),
      sub.closingRate,
    );
    const translatedLiabilitiesMinor = translateAmountMinor(
      Math.round(sub.liabilitiesMinor * shareFactor),
      sub.closingRate,
    );
    const translatedEquityMinor = translateAmountMinor(
      Math.round(sub.equityMinor * shareFactor),
      sub.closingRate,
    );
    const translatedRevenueMinor = translateAmountMinor(
      Math.round(sub.revenueMinor * shareFactor),
      sub.averageRate,
    );
    const translatedExpensesMinor = translateAmountMinor(
      Math.round(sub.expensesMinor * shareFactor),
      sub.averageRate,
    );

    const netIncomeAtAvg = translatedRevenueMinor - translatedExpensesMinor;
    const netIncomeAtClosing = translateAmountMinor(
      Math.round((sub.revenueMinor - sub.expensesMinor) * shareFactor),
      sub.closingRate,
    );
    const fctrMinor = netIncomeAtClosing - netIncomeAtAvg;

    const nciPct =
      sub.consolidationMethod === 'FULL'
        ? Math.max(0, 10000 - sub.ownershipPctBps) / 10000
        : 0;
    const nciMinor = Math.round(
      (translatedEquityMinor + netIncomeAtAvg) * nciPct,
    );

    totalAssetsMinor += translatedAssetsMinor;
    totalLiabilitiesMinor += translatedLiabilitiesMinor;
    totalEquityMinor += translatedEquityMinor - nciMinor;
    totalRevenueMinor += translatedRevenueMinor;
    totalExpensesMinor += translatedExpensesMinor;
    totalNciMinor += nciMinor;
    totalFctrMinor += fctrMinor;

    subsidiaries.push({
      entityId: sub.entityId,
      entityName: sub.entityName,
      accountingFramework: sub.accountingFramework,
      legalJurisdiction: sub.legalJurisdiction,
      baseCurrency: sub.baseCurrency,
      branchCount: sub.branchCount,
      ownershipPctBps: sub.ownershipPctBps,
      consolidationMethod: sub.consolidationMethod,
      translatedAssetsMinor,
      translatedLiabilitiesMinor,
      translatedEquityMinor,
      translatedRevenueMinor,
      translatedExpensesMinor,
      fctrMinor,
      nciMinor,
    });
  }

  let eliminatedRevenueExpenseMinor = 0;
  let eliminatedAssetLiabilityMinor = 0;

  for (const ic of params.intercompany) {
    if (!ic.eliminated) continue;
    if (ic.eliminationType === 'INTERCOMPANY_REVENUE_EXPENSE') {
      eliminatedRevenueExpenseMinor += ic.amountMinorInReportingCurrency;
    } else if (ic.eliminationType === 'INTERCOMPANY_RECEIVABLE_PAYABLE') {
      eliminatedAssetLiabilityMinor += ic.amountMinorInReportingCurrency;
    } else if (ic.eliminationType === 'UNREALIZED_INVENTORY_PROFIT') {
      eliminatedAssetLiabilityMinor += ic.amountMinorInReportingCurrency;
      totalExpensesMinor += ic.amountMinorInReportingCurrency;
    }
  }

  totalRevenueMinor = Math.max(
    0,
    totalRevenueMinor - eliminatedRevenueExpenseMinor,
  );
  totalExpensesMinor = Math.max(
    0,
    totalExpensesMinor - eliminatedRevenueExpenseMinor,
  );
  totalAssetsMinor = Math.max(
    0,
    totalAssetsMinor - eliminatedAssetLiabilityMinor,
  );
  totalLiabilitiesMinor = Math.max(
    0,
    totalLiabilitiesMinor - eliminatedAssetLiabilityMinor,
  );

  return {
    reportingCurrency: params.reportingCurrency,
    totalAssetsMinor,
    totalLiabilitiesMinor,
    totalEquityMinor,
    totalRevenueMinor,
    totalExpensesMinor,
    netIncomeMinor: totalRevenueMinor - totalExpensesMinor,
    totalNciMinor,
    totalFctrMinor,
    eliminatedRevenueExpenseMinor,
    eliminatedAssetLiabilityMinor,
    subsidiaries,
  };
}
