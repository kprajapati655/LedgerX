export type AnalysisCategory =
  | 'LIQUIDITY'
  | 'SOLVENCY'
  | 'PROFITABILITY'
  | 'RETURNS'
  | 'WORKING_CAPITAL'
  | 'VALUATION'
  | 'COSTING'
  | 'CAPITAL_BUDGETING';

export interface ExplainedMetric {
  key: string;
  label: string;
  category: AnalysisCategory;
  value: number;
  unit: 'RATIO' | 'PERCENT' | 'MINOR_CURRENCY' | 'PER_SHARE_MINOR' | 'UNITS' | 'PERIODS';
  formula: string;
  sourceFigures: Record<string, number>;
}

export interface RatioAnalysisInput {
  revenueMinor: number;
  cogsMinor: number;
  operatingExpensesMinor: number;
  depreciationAndAmortisationMinor: number;
  interestExpenseMinor: number;
  taxExpenseMinor: number;
  currentAssetsMinor: number;
  inventoryMinor: number;
  currentLiabilitiesMinor: number;
  totalAssetsMinor: number;
  totalLiabilitiesMinor: number;
  totalEquityMinor: number;
  weightedAverageShares: number;
  preferenceDividendMinor?: number;
}

function safeDivide(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Number((numerator / denominator).toFixed(4));
}

export function computeRatioAnalysisSuite(
  input: RatioAnalysisInput,
): ExplainedMetric[] {
  const grossProfitMinor = input.revenueMinor - input.cogsMinor;
  const ebitdaMinor =
    grossProfitMinor -
    input.operatingExpensesMinor +
    input.depreciationAndAmortisationMinor;
  const ebitMinor = ebitdaMinor - input.depreciationAndAmortisationMinor;
  const netProfitMinor =
    ebitMinor - input.interestExpenseMinor - input.taxExpenseMinor;
  const workingCapitalMinor =
    input.currentAssetsMinor - input.currentLiabilitiesMinor;
  const capitalEmployedMinor =
    input.totalAssetsMinor - input.currentLiabilitiesMinor;
  const prefDiv = input.preferenceDividendMinor ?? 0;

  return [
    {
      key: 'WORKING_CAPITAL',
      label: 'Working Capital',
      category: 'WORKING_CAPITAL',
      value: workingCapitalMinor,
      unit: 'MINOR_CURRENCY',
      formula: 'Current Assets - Current Liabilities',
      sourceFigures: {
        currentAssetsMinor: input.currentAssetsMinor,
        currentLiabilitiesMinor: input.currentLiabilitiesMinor,
      },
    },
    {
      key: 'CURRENT_RATIO',
      label: 'Current Ratio',
      category: 'LIQUIDITY',
      value: safeDivide(input.currentAssetsMinor, input.currentLiabilitiesMinor),
      unit: 'RATIO',
      formula: 'Current Assets / Current Liabilities',
      sourceFigures: {
        currentAssetsMinor: input.currentAssetsMinor,
        currentLiabilitiesMinor: input.currentLiabilitiesMinor,
      },
    },
    {
      key: 'QUICK_RATIO',
      label: 'Quick Ratio',
      category: 'LIQUIDITY',
      value: safeDivide(
        input.currentAssetsMinor - input.inventoryMinor,
        input.currentLiabilitiesMinor,
      ),
      unit: 'RATIO',
      formula: '(Current Assets - Inventory) / Current Liabilities',
      sourceFigures: {
        currentAssetsMinor: input.currentAssetsMinor,
        inventoryMinor: input.inventoryMinor,
        currentLiabilitiesMinor: input.currentLiabilitiesMinor,
      },
    },
    {
      key: 'DEBT_TO_EQUITY',
      label: 'Debt-to-Equity Ratio',
      category: 'SOLVENCY',
      value: safeDivide(input.totalLiabilitiesMinor, input.totalEquityMinor),
      unit: 'RATIO',
      formula: 'Total Liabilities / Total Equity',
      sourceFigures: {
        totalLiabilitiesMinor: input.totalLiabilitiesMinor,
        totalEquityMinor: input.totalEquityMinor,
      },
    },
    {
      key: 'GROSS_PROFIT_MARGIN',
      label: 'Gross Profit Margin',
      category: 'PROFITABILITY',
      value: Number(
        (safeDivide(grossProfitMinor, input.revenueMinor) * 100).toFixed(2),
      ),
      unit: 'PERCENT',
      formula: '((Revenue - COGS) / Revenue) * 100',
      sourceFigures: {
        revenueMinor: input.revenueMinor,
        cogsMinor: input.cogsMinor,
        grossProfitMinor,
      },
    },
    {
      key: 'NET_PROFIT_MARGIN',
      label: 'Net Profit Margin',
      category: 'PROFITABILITY',
      value: Number(
        (safeDivide(netProfitMinor, input.revenueMinor) * 100).toFixed(2),
      ),
      unit: 'PERCENT',
      formula: '(Net Profit / Revenue) * 100',
      sourceFigures: {
        netProfitMinor,
        revenueMinor: input.revenueMinor,
      },
    },
    {
      key: 'EBITDA',
      label: 'EBITDA',
      category: 'PROFITABILITY',
      value: ebitdaMinor,
      unit: 'MINOR_CURRENCY',
      formula: 'Operating Profit (EBIT) + Depreciation & Amortisation',
      sourceFigures: {
        ebitMinor,
        depreciationAndAmortisationMinor: input.depreciationAndAmortisationMinor,
      },
    },
    {
      key: 'EPS',
      label: 'Earnings Per Share (EPS)',
      category: 'VALUATION',
      value: Math.round(
        safeDivide(netProfitMinor - prefDiv, input.weightedAverageShares),
      ),
      unit: 'PER_SHARE_MINOR',
      formula: '(Net Profit - Preference Dividend) / Weighted Average Shares',
      sourceFigures: {
        netProfitMinor,
        preferenceDividendMinor: prefDiv,
        weightedAverageShares: input.weightedAverageShares,
      },
    },
    {
      key: 'ROE',
      label: 'Return on Equity (ROE)',
      category: 'RETURNS',
      value: Number(
        (safeDivide(netProfitMinor, input.totalEquityMinor) * 100).toFixed(2),
      ),
      unit: 'PERCENT',
      formula: '(Net Profit / Total Equity) * 100',
      sourceFigures: {
        netProfitMinor,
        totalEquityMinor: input.totalEquityMinor,
      },
    },
    {
      key: 'ROA',
      label: 'Return on Assets (ROA)',
      category: 'RETURNS',
      value: Number(
        (safeDivide(netProfitMinor, input.totalAssetsMinor) * 100).toFixed(2),
      ),
      unit: 'PERCENT',
      formula: '(Net Profit / Total Assets) * 100',
      sourceFigures: {
        netProfitMinor,
        totalAssetsMinor: input.totalAssetsMinor,
      },
    },
    {
      key: 'ROCE',
      label: 'Return on Capital Employed (ROCE)',
      category: 'RETURNS',
      value: Number(
        (safeDivide(ebitMinor, capitalEmployedMinor) * 100).toFixed(2),
      ),
      unit: 'PERCENT',
      formula: '(EBIT / (Total Assets - Current Liabilities)) * 100',
      sourceFigures: {
        ebitMinor,
        totalAssetsMinor: input.totalAssetsMinor,
        currentLiabilitiesMinor: input.currentLiabilitiesMinor,
        capitalEmployedMinor,
      },
    },
  ];
}

export interface BudgetVarianceResult {
  budgetAmountMinor: number;
  actualAmountMinor: number;
  varianceMinor: number;
  variancePct: number;
  status: 'FAVORABLE' | 'ADVERSE' | 'ON_TARGET';
  formula: string;
  sourceFigures: Record<string, number>;
}

export function computeBudgetVariance(params: {
  budgetAmountMinor: number;
  actualAmountMinor: number;
  isRevenueLine?: boolean;
}): BudgetVarianceResult {
  const diff = params.actualAmountMinor - params.budgetAmountMinor;
  const variancePct = Number(
    (safeDivide(diff, params.budgetAmountMinor) * 100).toFixed(2),
  );
  let status: BudgetVarianceResult['status'] = 'ON_TARGET';
  if (diff !== 0) {
    if (params.isRevenueLine) {
      status = diff > 0 ? 'FAVORABLE' : 'ADVERSE';
    } else {
      status = diff < 0 ? 'FAVORABLE' : 'ADVERSE';
    }
  }

  return {
    budgetAmountMinor: params.budgetAmountMinor,
    actualAmountMinor: params.actualAmountMinor,
    varianceMinor: diff,
    variancePct,
    status,
    formula: 'Actual Amount - Budget Amount',
    sourceFigures: {
      budgetAmountMinor: params.budgetAmountMinor,
      actualAmountMinor: params.actualAmountMinor,
    },
  };
}

export interface ForecastResult {
  periods: Array<{ periodNumber: number; projectedMinor: number }>;
  formula: string;
  sourceFigures: Record<string, number>;
}

export function computeGrowthForecast(params: {
  baseAmountMinor: number;
  growthRateBps: number;
  horizonPeriods: number;
}): ForecastResult {
  const periods: Array<{ periodNumber: number; projectedMinor: number }> = [];
  const rate = params.growthRateBps / 10000;
  for (let p = 1; p <= params.horizonPeriods; p += 1) {
    periods.push({
      periodNumber: p,
      projectedMinor: Math.round(params.baseAmountMinor * Math.pow(1 + rate, p)),
    });
  }

  return {
    periods,
    formula: 'Base Amount * (1 + Growth Rate) ^ Period',
    sourceFigures: {
      baseAmountMinor: params.baseAmountMinor,
      growthRateBps: params.growthRateBps,
      horizonPeriods: params.horizonPeriods,
    },
  };
}

export interface CostingAnalysisInput {
  unitsProduced: number;
  unitsSold: number;
  sellingPricePerUnitMinor: number;
  variableCostPerUnitMinor: number;
  fixedOverheadMinor: number;
  // Standard costing inputs
  standardQtyPerUnit: number;
  actualQtyUsed: number;
  standardMaterialPriceMinor: number;
  actualMaterialPriceMinor: number;
  standardHoursPerUnit: number;
  actualHoursWorked: number;
  standardLaborRateMinor: number;
  actualLaborRateMinor: number;
  targetProfitMinor?: number;
}

export function computeCostingAndCvpAnalysis(input: CostingAnalysisInput) {
  const produced = Math.max(1, input.unitsProduced);
  const sold = Math.max(0, input.unitsSold);
  const closingUnits = Math.max(0, produced - sold);

  const contributionPerUnitMinor =
    input.sellingPricePerUnitMinor - input.variableCostPerUnitMinor;
  const pvRatioPct = Number(
    (
      safeDivide(contributionPerUnitMinor, input.sellingPricePerUnitMinor) * 100
    ).toFixed(2),
  );

  // Marginal Costing
  const marginalProfitMinor =
    sold * contributionPerUnitMinor - input.fixedOverheadMinor;

  // Absorption Costing
  const fixedOverheadPerUnit = input.fixedOverheadMinor / produced;
  const absorbedFixedCogsMinor = Math.round(sold * fixedOverheadPerUnit);
  const absorptionProfitMinor =
    sold * contributionPerUnitMinor - absorbedFixedCogsMinor;

  // Break-even & CVP
  const breakEvenUnits =
    contributionPerUnitMinor > 0
      ? Math.ceil(input.fixedOverheadMinor / contributionPerUnitMinor)
      : 0;
  const breakEvenSalesMinor = breakEvenUnits * input.sellingPricePerUnitMinor;
  const marginOfSafetyUnits = Math.max(0, sold - breakEvenUnits);
  const targetProfitMinor = input.targetProfitMinor ?? 0;
  const targetProfitUnits =
    contributionPerUnitMinor > 0
      ? Math.ceil(
          (input.fixedOverheadMinor + targetProfitMinor) /
            contributionPerUnitMinor,
        )
      : 0;

  // Standard Costing Variances
  const standardQtyAllowed = produced * input.standardQtyPerUnit;
  const materialPriceVarianceMinor = Math.round(
    (input.standardMaterialPriceMinor - input.actualMaterialPriceMinor) *
      input.actualQtyUsed,
  );
  const materialUsageVarianceMinor = Math.round(
    (standardQtyAllowed - input.actualQtyUsed) *
      input.standardMaterialPriceMinor,
  );

  const standardHoursAllowed = produced * input.standardHoursPerUnit;
  const laborRateVarianceMinor = Math.round(
    (input.standardLaborRateMinor - input.actualLaborRateMinor) *
      input.actualHoursWorked,
  );
  const laborEfficiencyVarianceMinor = Math.round(
    (standardHoursAllowed - input.actualHoursWorked) *
      input.standardLaborRateMinor,
  );

  const metrics: ExplainedMetric[] = [
    {
      key: 'MARGINAL_PROFIT',
      label: 'Marginal Costing Profit',
      category: 'COSTING',
      value: marginalProfitMinor,
      unit: 'MINOR_CURRENCY',
      formula: '(Units Sold * Contribution/Unit) - Total Fixed Overhead',
      sourceFigures: {
        unitsSold: sold,
        contributionPerUnitMinor,
        fixedOverheadMinor: input.fixedOverheadMinor,
      },
    },
    {
      key: 'ABSORPTION_PROFIT',
      label: 'Absorption Costing Profit',
      category: 'COSTING',
      value: absorptionProfitMinor,
      unit: 'MINOR_CURRENCY',
      formula:
        '(Units Sold * Contribution/Unit) - (Units Sold * (Fixed Overhead / Units Produced))',
      sourceFigures: {
        unitsSold: sold,
        unitsProduced: produced,
        closingUnits,
        absorbedFixedCogsMinor,
      },
    },
    {
      key: 'BREAK_EVEN_UNITS',
      label: 'Break-Even Point (Units)',
      category: 'COSTING',
      value: breakEvenUnits,
      unit: 'UNITS',
      formula: 'Fixed Overhead / (Selling Price/Unit - Variable Cost/Unit)',
      sourceFigures: {
        fixedOverheadMinor: input.fixedOverheadMinor,
        sellingPricePerUnitMinor: input.sellingPricePerUnitMinor,
        variableCostPerUnitMinor: input.variableCostPerUnitMinor,
        contributionPerUnitMinor,
      },
    },
    {
      key: 'BREAK_EVEN_SALES',
      label: 'Break-Even Sales Value',
      category: 'COSTING',
      value: breakEvenSalesMinor,
      unit: 'MINOR_CURRENCY',
      formula: 'Break-Even Units * Selling Price/Unit',
      sourceFigures: {
        breakEvenUnits,
        sellingPricePerUnitMinor: input.sellingPricePerUnitMinor,
        pvRatioPct,
      },
    },
    {
      key: 'MARGIN_OF_SAFETY_UNITS',
      label: 'Margin of Safety (Units)',
      category: 'COSTING',
      value: marginOfSafetyUnits,
      unit: 'UNITS',
      formula: 'Units Sold - Break-Even Units',
      sourceFigures: { unitsSold: sold, breakEvenUnits },
    },
    {
      key: 'TARGET_PROFIT_UNITS',
      label: 'CVP Target Profit Volume (Units)',
      category: 'COSTING',
      value: targetProfitUnits,
      unit: 'UNITS',
      formula: '(Fixed Overhead + Target Profit) / Contribution per Unit',
      sourceFigures: {
        fixedOverheadMinor: input.fixedOverheadMinor,
        targetProfitMinor,
        contributionPerUnitMinor,
      },
    },
    {
      key: 'MATERIAL_PRICE_VARIANCE',
      label: 'Standard Cost: Material Price Variance',
      category: 'COSTING',
      value: materialPriceVarianceMinor,
      unit: 'MINOR_CURRENCY',
      formula: '(Standard Price - Actual Price) * Actual Qty',
      sourceFigures: {
        standardMaterialPriceMinor: input.standardMaterialPriceMinor,
        actualMaterialPriceMinor: input.actualMaterialPriceMinor,
        actualQtyUsed: input.actualQtyUsed,
      },
    },
    {
      key: 'MATERIAL_USAGE_VARIANCE',
      label: 'Standard Cost: Material Usage Variance',
      category: 'COSTING',
      value: materialUsageVarianceMinor,
      unit: 'MINOR_CURRENCY',
      formula: '(Standard Qty Allowed - Actual Qty) * Standard Price',
      sourceFigures: {
        standardQtyAllowed,
        actualQtyUsed: input.actualQtyUsed,
        standardMaterialPriceMinor: input.standardMaterialPriceMinor,
      },
    },
    {
      key: 'LABOR_RATE_VARIANCE',
      label: 'Standard Cost: Labor Rate Variance',
      category: 'COSTING',
      value: laborRateVarianceMinor,
      unit: 'MINOR_CURRENCY',
      formula: '(Standard Rate - Actual Rate) * Actual Hours',
      sourceFigures: {
        standardLaborRateMinor: input.standardLaborRateMinor,
        actualLaborRateMinor: input.actualLaborRateMinor,
        actualHoursWorked: input.actualHoursWorked,
      },
    },
    {
      key: 'LABOR_EFFICIENCY_VARIANCE',
      label: 'Standard Cost: Labor Efficiency Variance',
      category: 'COSTING',
      value: laborEfficiencyVarianceMinor,
      unit: 'MINOR_CURRENCY',
      formula: '(Standard Hours Allowed - Actual Hours) * Standard Rate',
      sourceFigures: {
        standardHoursAllowed,
        actualHoursWorked: input.actualHoursWorked,
        standardLaborRateMinor: input.standardLaborRateMinor,
      },
    },
  ];

  return {
    pvRatioPct,
    metrics,
  };
}

export interface CapitalBudgetingInput {
  initialOutlayMinor: number;
  discountRateBps: number;
  cashFlowsMinor: number[];
}

export function computeCapitalBudgeting(input: CapitalBudgetingInput) {
  const rate = input.discountRateBps / 10000;
  let pvInflows = 0;
  input.cashFlowsMinor.forEach((cf, idx) => {
    pvInflows += cf / Math.pow(1 + rate, idx + 1);
  });
  const npvMinor = Math.round(pvInflows - input.initialOutlayMinor);

  // Payback periods
  let cumulative = -input.initialOutlayMinor;
  let paybackPeriods = 0;
  for (let i = 0; i < input.cashFlowsMinor.length; i += 1) {
    const cf = input.cashFlowsMinor[i] ?? 0;
    if (cumulative + cf >= 0 && cf > 0) {
      paybackPeriods = Number((i + Math.abs(cumulative) / cf).toFixed(2));
      break;
    }
    cumulative += cf;
  }

  // IRR via deterministic bisection in [-0.5, 5.0]
  const npvAt = (r: number) => {
    let val = -input.initialOutlayMinor;
    for (let i = 0; i < input.cashFlowsMinor.length; i += 1) {
      val += (input.cashFlowsMinor[i] ?? 0) / Math.pow(1 + r, i + 1);
    }
    return val;
  };

  let low = -0.5;
  let high = 5.0;
  for (let iter = 0; iter < 60; iter += 1) {
    const mid = (low + high) / 2;
    if (npvAt(mid) > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const irrBps = Math.round(((low + high) / 2) * 10000);

  const sourceFigures: Record<string, number> = {
    initialOutlayMinor: input.initialOutlayMinor,
    discountRateBps: input.discountRateBps,
    pvOfInflowsMinor: Math.round(pvInflows),
  };
  input.cashFlowsMinor.forEach((cf, idx) => {
    sourceFigures[`year${idx + 1}CashFlowMinor`] = cf;
  });

  const metrics: ExplainedMetric[] = [
    {
      key: 'NPV',
      label: 'Net Present Value (NPV)',
      category: 'CAPITAL_BUDGETING',
      value: npvMinor,
      unit: 'MINOR_CURRENCY',
      formula: 'Sum(CF_t / (1 + r)^t) - Initial Outlay',
      sourceFigures,
    },
    {
      key: 'IRR',
      label: 'Internal Rate of Return (IRR)',
      category: 'CAPITAL_BUDGETING',
      value: Number((irrBps / 100).toFixed(2)),
      unit: 'PERCENT',
      formula: 'Discount rate r where NPV(r) = 0',
      sourceFigures,
    },
    {
      key: 'PAYBACK_PERIOD',
      label: 'Payback Period',
      category: 'CAPITAL_BUDGETING',
      value: paybackPeriods,
      unit: 'PERIODS',
      formula: 'Time required for cumulative cash inflows to recover Initial Outlay',
      sourceFigures,
    },
  ];

  return {
    npvMinor,
    irrBps,
    paybackPeriods,
    metrics,
  };
}
