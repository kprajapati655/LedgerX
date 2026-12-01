import { describe, expect, it } from 'vitest';
import {
  computeBudgetVariance,
  computeCapitalBudgeting,
  computeCostingAndCvpAnalysis,
  computeGrowthForecast,
  computeRatioAnalysisSuite,
} from '../financial-analysis.js';

describe('Financial & Management Analysis pure engine', () => {
  it('computes ratios, working capital, EBITDA, EPS, ROE, ROA, ROCE with formulas and source figures', () => {
    const metrics = computeRatioAnalysisSuite({
      revenueMinor: 1_000_000,
      cogsMinor: 600_000,
      operatingExpensesMinor: 150_000,
      depreciationAndAmortisationMinor: 50_000,
      interestExpenseMinor: 20_000,
      taxExpenseMinor: 45_000,
      currentAssetsMinor: 400_000,
      inventoryMinor: 100_000,
      currentLiabilitiesMinor: 200_000,
      totalAssetsMinor: 1_200_000,
      totalLiabilitiesMinor: 500_000,
      totalEquityMinor: 700_000,
      weightedAverageShares: 10_000,
    });

    const wc = metrics.find((m) => m.key === 'WORKING_CAPITAL');
    expect(wc?.value).toBe(200_000);
    expect(wc?.formula).toBeTruthy();
    expect(wc?.sourceFigures.currentAssetsMinor).toBe(400_000);

    const ebitda = metrics.find((m) => m.key === 'EBITDA');
    expect(ebitda?.value).toBe(300_000);
  });

  it('computes budget variance, growth forecast, CVP/costing, and NPV/IRR', () => {
    const variance = computeBudgetVariance({
      budgetAmountMinor: 100_000,
      actualAmountMinor: 90_000,
      isRevenueLine: false,
    });
    expect(variance.status).toBe('FAVORABLE');
    expect(variance.formula).toBe('Actual Amount - Budget Amount');

    const forecast = computeGrowthForecast({
      baseAmountMinor: 100_000,
      growthRateBps: 1000,
      horizonPeriods: 2,
    });
    expect(forecast.periods[1]?.projectedMinor).toBe(121_000);

    const costing = computeCostingAndCvpAnalysis({
      unitsProduced: 1000,
      unitsSold: 800,
      sellingPricePerUnitMinor: 1000,
      variableCostPerUnitMinor: 600,
      fixedOverheadMinor: 200_000,
      standardQtyPerUnit: 2,
      actualQtyUsed: 2100,
      standardMaterialPriceMinor: 50,
      actualMaterialPriceMinor: 55,
      standardHoursPerUnit: 1,
      actualHoursWorked: 980,
      standardLaborRateMinor: 100,
      actualLaborRateMinor: 100,
      targetProfitMinor: 120_000,
    });
    const be = costing.metrics.find((m) => m.key === 'BREAK_EVEN_UNITS');
    expect(be?.value).toBe(500);

    const cap = computeCapitalBudgeting({
      initialOutlayMinor: 100_000,
      discountRateBps: 1000,
      cashFlowsMinor: [60_000, 60_000, 60_000],
    });
    expect(cap.npvMinor).toBeGreaterThan(40_000);
    expect(cap.irrBps).toBeGreaterThan(3000);
  });
});
