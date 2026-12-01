import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { ExplainedMetric } from '@ledgerx/reporting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

type AnalysisTab = 'ratios' | 'budgeting' | 'costing' | 'capital';

function renderMetricValue(metric: ExplainedMetric, currency: string): string {
  switch (metric.unit) {
    case 'MINOR_CURRENCY':
    case 'PER_SHARE_MINOR':
      return `${currency} ${formatMinor(metric.value)}`;
    case 'PERCENT':
      return `${metric.value.toFixed(2)}%`;
    case 'RATIO':
      return `${metric.value.toFixed(2)}x`;
    case 'UNITS':
      return `${metric.value} units`;
    case 'PERIODS':
      return `${metric.value} periods`;
  }
}

export function FinancialAnalysisPage() {
  const { activeOrganisation, activeEntity } = useTenantContext();
  const activeOrganisationId = activeOrganisation?.id ?? null;
  const activeEntityId = activeEntity?.id ?? null;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<AnalysisTab>('ratios');
  const [shares, setShares] = useState('10000');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Budget & Forecast state
  const [budgetTitle, setBudgetTitle] = useState('FY26 Operating Budget');
  const [budgetFy, setBudgetFy] = useState('FY 2026-27');
  const [budgetCode, setBudgetCode] = useState('5001');
  const [budgetAccount, setBudgetAccount] = useState('Operating Expenses');
  const [budgetMajor, setBudgetMajor] = useState('100000');
  const [actualMajor, setActualMajor] = useState('92000');

  const [forecastBaseMajor, setForecastBaseMajor] = useState('100000');
  const [forecastGrowthPct, setForecastGrowthPct] = useState('10');
  const [forecastHorizon, setForecastHorizon] = useState('4');

  // Costing & CVP state
  const [unitsProduced, setUnitsProduced] = useState('1000');
  const [unitsSold, setUnitsSold] = useState('800');
  const [sellingPriceMajor, setSellingPriceMajor] = useState('500');
  const [varCostMajor, setVarCostMajor] = useState('300');
  const [fixedOhMajor, setFixedOhMajor] = useState('100000');
  const [targetProfitMajor, setTargetProfitMajor] = useState('50000');

  // Capital Budgeting state
  const [projectName, setProjectName] = useState('Automated Warehouse');
  const [discountRatePct, setDiscountRatePct] = useState('10');
  const [initialOutlayMajor, setInitialOutlayMajor] = useState('500000');
  const [cashFlowsCsv, setCashFlowsCsv] = useState('200000, 220000, 250000');

  const ratiosQuery = useQuery({
    queryKey: ['analysis-ratios', activeOrganisationId, activeEntityId, shares],
    queryFn: () =>
      accountingService.getAnalysisRatios(
        activeOrganisationId!,
        activeEntityId!,
        Math.max(1, Number(shares) || 10000),
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const budgetsQuery = useQuery({
    queryKey: ['analysis-budgets', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listBudgets(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const capitalQuery = useQuery({
    queryKey: ['analysis-capital', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listCapitalProjects(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const createBudgetMutation = useMutation({
    mutationFn: () =>
      accountingService.createBudget(activeOrganisationId!, activeEntityId!, {
        title: budgetTitle,
        financialYearLabel: budgetFy,
        accountCode: budgetCode,
        accountName: budgetAccount,
        isRevenueLine: false,
        budgetAmountMinor: Math.round(Number(budgetMajor || 0) * 100),
        actualAmountMinor: Math.round(Number(actualMajor || 0) * 100),
      }),
    onSuccess: () => {
      setErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ['analysis-budgets'] });
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const forecastMutation = useMutation({
    mutationFn: () =>
      accountingService.runForecast(activeOrganisationId!, activeEntityId!, {
        baseAmountMinor: Math.round(Number(forecastBaseMajor || 0) * 100),
        growthRateBps: Math.round(Number(forecastGrowthPct || 0) * 100),
        horizonPeriods: Math.max(1, Number(forecastHorizon) || 4),
      }),
    onError: (err) => setErrorMessage(err.message),
  });

  const costingMutation = useMutation({
    mutationFn: () =>
      accountingService.runCosting(activeOrganisationId!, activeEntityId!, {
        unitsProduced: Math.max(1, Number(unitsProduced) || 1),
        unitsSold: Math.max(0, Number(unitsSold) || 0),
        sellingPricePerUnitMinor: Math.round(Number(sellingPriceMajor || 0) * 100),
        variableCostPerUnitMinor: Math.round(Number(varCostMajor || 0) * 100),
        fixedOverheadMinor: Math.round(Number(fixedOhMajor || 0) * 100),
        standardQtyPerUnit: 2,
        actualQtyUsed: 2100,
        standardMaterialPriceMinor: 5000,
        actualMaterialPriceMinor: 5200,
        standardHoursPerUnit: 1,
        actualHoursWorked: 980,
        standardLaborRateMinor: 10000,
        actualLaborRateMinor: 10000,
        targetProfitMinor: Math.round(Number(targetProfitMajor || 0) * 100),
      }),
    onError: (err) => setErrorMessage(err.message),
  });

  const capitalMutation = useMutation({
    mutationFn: () => {
      const cashFlowsMinor = cashFlowsCsv
        .split(',')
        .map((s) => Math.round(Number(s.trim() || 0) * 100))
        .filter((n) => !Number.isNaN(n));
      return accountingService.createCapitalProject(
        activeOrganisationId!,
        activeEntityId!,
        {
          projectName,
          discountRateBps: Math.round(Number(discountRatePct || 0) * 100),
          initialOutlayMinor: Math.round(Number(initialOutlayMajor || 0) * 100),
          cashFlowsMinor: cashFlowsMinor.length > 0 ? cashFlowsMinor : [0],
        },
      );
    },
    onSuccess: () => {
      setErrorMessage(null);
      queryClient.invalidateQueries({ queryKey: ['analysis-capital'] });
    },
    onError: (err) => setErrorMessage(err.message),
  });

  if (!activeOrganisationId || !activeEntityId || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Financial & Management Analysis"
          description="Ratios, profitability, liquidity, solvency, EBITDA/EPS/ROE/ROA/ROCE, budgeting, forecasting, cost accounting, CVP, and capital budgeting (NPV & IRR)."
        />
        <EmptyState
          title="Select an organisation and legal entity first"
          description="Use the Administration workspace to select an active organisation and legal entity before running financial and management analysis."
        />
      </div>
    );
  }

  const currency = activeEntity.baseCurrency;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial & Management Analysis"
        description={`Transparent ratios, costing, budgeting, and NPV/IRR with explicit formulas and source figures for ${activeEntity.name} (${currency})`}
      />

      {errorMessage ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['ratios', 'Ratios, Profitability & Returns'],
            ['budgeting', 'Budgeting, Forecasting & Variance'],
            ['costing', 'Cost Accounting, Standard Cost & CVP'],
            ['capital', 'Capital Budgeting (NPV & IRR)'],
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              activeTab === tabKey
                ? 'bg-slate-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'ratios' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-xs">
            <label className="font-medium text-slate-700">
              Weighted Avg. Shares (for EPS):
            </label>
            <input
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              className="w-32 rounded-md border border-slate-300 px-2.5 py-1 tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(ratiosQuery.data ?? []).map((metric) => (
              <Panel key={metric.key} title={metric.label}>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold tabular-nums text-slate-900">
                      {renderMetricValue(metric, currency)}
                    </span>
                    <Badge tone="neutral">{metric.category}</Badge>
                  </div>
                  <div className="rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700">
                    Formula: {metric.formula}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Source Figures:{' '}
                    {Object.entries(metric.sourceFigures)
                      .map(([k, v]) => `${k}=${v}`)
                      .join(', ')}
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        </div>
      ) : null}

      {activeTab === 'budgeting' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Budget vs Actual Variance">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={budgetTitle}
                  onChange={(e) => setBudgetTitle(e.target.value)}
                  placeholder="Title"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={budgetFy}
                  onChange={(e) => setBudgetFy(e.target.value)}
                  placeholder="FY"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={budgetCode}
                  onChange={(e) => setBudgetCode(e.target.value)}
                  placeholder="Account Code"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={budgetAccount}
                  onChange={(e) => setBudgetAccount(e.target.value)}
                  placeholder="Account Name"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={budgetMajor}
                  onChange={(e) => setBudgetMajor(e.target.value)}
                  placeholder={`Budget (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={actualMajor}
                  onChange={(e) => setActualMajor(e.target.value)}
                  placeholder={`Actual (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button
                onClick={() => createBudgetMutation.mutate()}
                disabled={createBudgetMutation.isPending}
              >
                Save Budget & Compute Variance
              </Button>

              <div className="space-y-2 pt-2">
                {(budgetsQuery.data ?? []).map((b) => (
                  <div
                    key={b.id}
                    className="rounded border border-slate-200 p-2.5"
                  >
                    <div className="flex items-center justify-between font-medium text-slate-900">
                      <span>
                        {b.accountCode} — {b.accountName}
                      </span>
                      <Badge
                        tone={b.status === 'FAVORABLE' ? 'success' : 'warning'}
                      >
                        {b.status} ({b.variancePct}%)
                      </Badge>
                    </div>
                    <div className="text-slate-600 tabular-nums">
                      Budget: {currency} {formatMinor(b.budgetAmountMinor)} | Actual:{' '}
                      {currency} {formatMinor(b.actualAmountMinor)} | Variance:{' '}
                      {currency} {formatMinor(b.varianceMinor)}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      Formula: {b.formula}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Multi-Period Forecasting">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={forecastBaseMajor}
                  onChange={(e) => setForecastBaseMajor(e.target.value)}
                  placeholder={`Base (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={forecastGrowthPct}
                  onChange={(e) => setForecastGrowthPct(e.target.value)}
                  placeholder="Growth %"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={forecastHorizon}
                  onChange={(e) => setForecastHorizon(e.target.value)}
                  placeholder="Periods"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button
                onClick={() => forecastMutation.mutate()}
                disabled={forecastMutation.isPending}
              >
                Generate Forecast
              </Button>

              {forecastMutation.data ? (
                <div className="space-y-2 pt-2">
                  <div className="rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700">
                    Formula: {forecastMutation.data.formula}
                  </div>
                  {forecastMutation.data.periods.map((p) => (
                    <div
                      key={p.periodNumber}
                      className="flex justify-between rounded border border-slate-200 px-2.5 py-1.5 tabular-nums"
                    >
                      <span>Period {p.periodNumber}</span>
                      <span className="font-medium">
                        {currency} {formatMinor(p.projectedMinor)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'costing' ? (
        <div className="space-y-4">
          <Panel title="Marginal, Absorption, Standard Costing & Break-Even / CVP">
            <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-6">
              <input
                value={unitsProduced}
                onChange={(e) => setUnitsProduced(e.target.value)}
                placeholder="Units Produced"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <input
                value={unitsSold}
                onChange={(e) => setUnitsSold(e.target.value)}
                placeholder="Units Sold"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <input
                value={sellingPriceMajor}
                onChange={(e) => setSellingPriceMajor(e.target.value)}
                placeholder="Price/Unit"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <input
                value={varCostMajor}
                onChange={(e) => setVarCostMajor(e.target.value)}
                placeholder="Var Cost/Unit"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <input
                value={fixedOhMajor}
                onChange={(e) => setFixedOhMajor(e.target.value)}
                placeholder="Fixed Overhead"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <input
                value={targetProfitMajor}
                onChange={(e) => setTargetProfitMajor(e.target.value)}
                placeholder="Target Profit"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
            </div>
            <div className="mt-3">
              <Button
                onClick={() => costingMutation.mutate()}
                disabled={costingMutation.isPending}
              >
                Run Costing & CVP Suite
              </Button>
            </div>
          </Panel>

          {costingMutation.data ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {costingMutation.data.metrics.map((m) => (
                <Panel key={m.key} title={m.label}>
                  <div className="space-y-1.5 text-xs">
                    <div className="text-base font-semibold tabular-nums text-slate-900">
                      {renderMetricValue(m, currency)}
                    </div>
                    <div className="rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700">
                      Formula: {m.formula}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Source Figures:{' '}
                      {Object.entries(m.sourceFigures)
                        .map(([k, v]) => `${k}=${v}`)
                        .join(', ')}
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {activeTab === 'capital' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Capital Budgeting Evaluator (NPV, IRR, Payback)">
            <div className="space-y-3 text-xs">
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Project Name"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={discountRatePct}
                  onChange={(e) => setDiscountRatePct(e.target.value)}
                  placeholder="Discount Rate %"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={initialOutlayMajor}
                  onChange={(e) => setInitialOutlayMajor(e.target.value)}
                  placeholder={`Initial Outlay (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <input
                value={cashFlowsCsv}
                onChange={(e) => setCashFlowsCsv(e.target.value)}
                placeholder="Comma-separated cash inflows"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
              />
              <Button
                onClick={() => capitalMutation.mutate()}
                disabled={capitalMutation.isPending}
              >
                Evaluate & Save Project
              </Button>
            </div>
          </Panel>

          <Panel title="Evaluated Capital Projects">
            <div className="space-y-2 text-xs">
              {(capitalQuery.data ?? []).map((proj) => (
                <div
                  key={proj.id}
                  className="rounded border border-slate-200 p-3"
                >
                  <div className="flex items-center justify-between font-medium text-slate-900">
                    <span>{proj.projectName}</span>
                    <Badge tone={proj.npvMinor >= 0 ? 'success' : 'warning'}>
                      {proj.npvMinor >= 0 ? 'ACCEPT' : 'REJECT'}
                    </Badge>
                  </div>
                  <div className="mt-1 text-slate-600 tabular-nums">
                    NPV: {currency} {formatMinor(proj.npvMinor)} | IRR:{' '}
                    {(proj.irrBps / 100).toFixed(2)}% | Payback:{' '}
                    {proj.paybackPeriods} periods
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500">
                    Formula: Sum(CF_t / (1 + r)^t) - Initial Outlay (r=
                    {(proj.discountRateBps / 100).toFixed(2)}%, Outlay=
                    {proj.initialOutlayMinor})
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
