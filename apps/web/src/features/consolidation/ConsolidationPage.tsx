import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  GLOBAL_LOCALE_LABELS,
  formatLocalizedDate,
  type SupportedLocaleCode,
} from '@ledgerx/reporting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

type ConsolidationTab = 'groups' | 'fx' | 'intercompany' | 'report';

export function ConsolidationPage() {
  const { activeOrganisation, entities } = useTenantContext();
  const activeOrganisationId = activeOrganisation?.id ?? null;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ConsolidationTab>('groups');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [uiLocale, setUiLocale] = useState<SupportedLocaleCode>('en-IN');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Group form
  const [groupName, setGroupName] = useState('Global Holdings Group');
  const [reportingCurrency, setReportingCurrency] = useState('INR');
  const [reportingFramework, setReportingFramework] = useState('IFRS');

  // Member form
  const [memberEntityId, setMemberEntityId] = useState('');
  const [ownershipPct, setOwnershipPct] = useState('100');
  const [method, setMethod] = useState<'FULL' | 'EQUITY' | 'PROPORTIONATE'>('FULL');

  // FX Rate form
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [closingRate, setClosingRate] = useState('85.0');
  const [averageRate, setAverageRate] = useState('84.2');

  // Intercompany form
  const [fromEntityId, setFromEntityId] = useState('');
  const [toEntityId, setToEntityId] = useState('');
  const [elimType, setElimType] = useState<
    | 'INTERCOMPANY_REVENUE_EXPENSE'
    | 'INTERCOMPANY_RECEIVABLE_PAYABLE'
    | 'INTERCOMPANY_DIVIDEND'
    | 'UNREALIZED_INVENTORY_PROFIT'
  >('INTERCOMPANY_REVENUE_EXPENSE');
  const [icAmountMajor, setIcAmountMajor] = useState('10000');
  const [icDescription, setIcDescription] = useState('Intercompany management fee');

  const groupsQuery = useQuery({
    queryKey: ['consolidation-groups', activeOrganisationId],
    queryFn: () => accountingService.listConsolidationGroups(activeOrganisationId!),
    enabled: Boolean(activeOrganisationId),
  });

  useEffect(() => {
    if (!selectedGroupId && groupsQuery.data?.[0]) {
      setSelectedGroupId(groupsQuery.data[0].id);
    }
  }, [groupsQuery.data, selectedGroupId]);

  const fxQuery = useQuery({
    queryKey: ['fx-rates', activeOrganisationId],
    queryFn: () => accountingService.listFxRates(activeOrganisationId!),
    enabled: Boolean(activeOrganisationId),
  });

  const icQuery = useQuery({
    queryKey: ['intercompany', activeOrganisationId, selectedGroupId],
    queryFn: () =>
      accountingService.listIntercompany(activeOrganisationId!, selectedGroupId),
    enabled: Boolean(activeOrganisationId && selectedGroupId),
  });

  const reportQuery = useQuery({
    queryKey: ['consolidated-report', activeOrganisationId, selectedGroupId],
    queryFn: () =>
      accountingService.getConsolidatedReport(
        activeOrganisationId!,
        selectedGroupId,
      ),
    enabled: Boolean(activeOrganisationId && selectedGroupId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['consolidation-groups'] });
    queryClient.invalidateQueries({ queryKey: ['fx-rates'] });
    queryClient.invalidateQueries({ queryKey: ['intercompany'] });
    queryClient.invalidateQueries({ queryKey: ['consolidated-report'] });
  };

  const createGroupMutation = useMutation({
    mutationFn: () =>
      accountingService.createConsolidationGroup(activeOrganisationId!, {
        name: groupName,
        reportingCurrency,
        reportingFramework,
        locale: uiLocale,
      }),
    onSuccess: (g) => {
      setErrorMessage(null);
      setSelectedGroupId(g.id);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const addMemberMutation = useMutation({
    mutationFn: () =>
      accountingService.addConsolidationMember(
        activeOrganisationId!,
        selectedGroupId,
        {
          entityId: memberEntityId || (entities[0]?.id ?? ''),
          ownershipPctBps: Math.round(Number(ownershipPct || 100) * 100),
          consolidationMethod: method,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const createFxMutation = useMutation({
    mutationFn: () =>
      accountingService.createFxRate(activeOrganisationId!, {
        fromCurrency,
        toCurrency,
        effectiveDate: '2026-12-01',
        closingRate: Number(closingRate || 1),
        averageRate: Number(averageRate || 1),
      }),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  const createIcMutation = useMutation({
    mutationFn: () =>
      accountingService.createIntercompany(
        activeOrganisationId!,
        selectedGroupId,
        {
          fromEntityId: fromEntityId || (entities[0]?.id ?? ''),
          toEntityId: toEntityId || (entities[1]?.id ?? entities[0]?.id ?? ''),
          eliminationType: elimType,
          amountMinor: Math.round(Number(icAmountMajor || 0) * 100),
          currency: reportingCurrency,
          eliminated: true,
          description: icDescription,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (e) => setErrorMessage(e.message),
  });

  if (!activeOrganisationId || !activeOrganisation) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Multi-Entity Consolidation & Global Capabilities"
          description="Multi-company, multi-entity, multi-branch, multi-currency FX translation, intercompany eliminations, group reporting, multi-language, and localized dates."
        />
        <EmptyState
          title="Select an organisation first"
          description="Use the Administration workspace to select an active organisation before configuring consolidation groups."
        />
      </div>
    );
  }

  const labels = GLOBAL_LOCALE_LABELS[uiLocale];
  const rep = reportQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi-Entity Consolidation & Global Capabilities"
        description={`Group reporting, FX translation, intercompany eliminations, and localized presentation for ${activeOrganisation.name}`}
      />

      {errorMessage ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['groups', 'Groups & Entities'],
              ['fx', 'Foreign Exchange Rates'],
              ['intercompany', 'Intercompany Eliminations'],
              ['report', 'Consolidated Group Report'],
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

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="rounded-md border border-slate-300 px-2.5 py-1.5"
          >
            <option value="">-- Select Group --</option>
            {(groupsQuery.data ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.reportingCurrency})
              </option>
            ))}
          </select>

          <select
            value={uiLocale}
            onChange={(e) => setUiLocale(e.target.value as SupportedLocaleCode)}
            className="rounded-md border border-slate-300 px-2.5 py-1.5"
          >
            <option value="en-IN">English (India — DD/MM/YYYY)</option>
            <option value="en-US">English (US — MM/DD/YYYY)</option>
            <option value="en-GB">English (UK — DD/MM/YYYY)</option>
            <option value="hi-IN">हिन्दी (India — DD/MM/YYYY)</option>
            <option value="de-DE">Deutsch (DE — DD.MM.YYYY)</option>
            <option value="ja-JP">日本語 (JP — YYYY/MM/DD)</option>
          </select>
        </div>
      </div>

      {activeTab === 'groups' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Create Consolidation Group">
            <div className="space-y-3 text-xs">
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group Name"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={reportingCurrency}
                  onChange={(e) => setReportingCurrency(e.target.value)}
                  placeholder="Reporting Currency (INR/USD)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={reportingFramework}
                  onChange={(e) => setReportingFramework(e.target.value)}
                  placeholder="Group Framework (IFRS/IND_AS)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <Button
                onClick={() => createGroupMutation.mutate()}
                disabled={createGroupMutation.isPending}
              >
                Create Consolidation Group
              </Button>
            </div>
          </Panel>

          <Panel title="Add Entity Member (Multi-Framework & Multi-Jurisdiction)">
            {!selectedGroupId ? (
              <p className="text-xs text-slate-600">Select or create a group first.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <select
                  value={memberEntityId || (entities[0]?.id ?? '')}
                  onChange={(e) => setMemberEntityId(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ent.baseCurrency} | {ent.accountingFramework} |{' '}
                      {ent.legalJurisdiction})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={ownershipPct}
                    onChange={(e) => setOwnershipPct(e.target.value)}
                    placeholder="Ownership %"
                    className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as typeof method)}
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  >
                    <option value="FULL">Full Consolidation</option>
                    <option value="PROPORTIONATE">Proportionate</option>
                    <option value="EQUITY">Equity Method</option>
                  </select>
                </div>
                <Button onClick={() => addMemberMutation.mutate()}>
                  Add / Update Subsidiary
                </Button>
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'fx' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Set Foreign Exchange Rates">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                  placeholder="From (e.g. USD)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                  placeholder="To (e.g. INR)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={closingRate}
                  onChange={(e) => setClosingRate(e.target.value)}
                  placeholder="Closing Rate (BS)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={averageRate}
                  onChange={(e) => setAverageRate(e.target.value)}
                  placeholder="Average Rate (P&L)"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button onClick={() => createFxMutation.mutate()}>
                Save FX Rate
              </Button>
            </div>
          </Panel>

          <Panel title="Active FX Rates">
            <div className="space-y-2 text-xs">
              {(fxQuery.data ?? []).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <span className="font-medium text-slate-900">
                    {r.fromCurrency} → {r.toCurrency} (
                    {formatLocalizedDate(r.effectiveDate, uiLocale)})
                  </span>
                  <span className="text-slate-600 tabular-nums">
                    Closing: {r.closingRate} | Avg: {r.averageRate}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'intercompany' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Record Intercompany Elimination">
            {!selectedGroupId ? (
              <p className="text-xs text-slate-600">Select a group first.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={fromEntityId || (entities[0]?.id ?? '')}
                    onChange={(e) => setFromEntityId(e.target.value)}
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  >
                    {entities.map((ent) => (
                      <option key={ent.id} value={ent.id}>
                        From: {ent.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={toEntityId || (entities[1]?.id ?? entities[0]?.id ?? '')}
                    onChange={(e) => setToEntityId(e.target.value)}
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  >
                    {entities.map((ent) => (
                      <option key={ent.id} value={ent.id}>
                        To: {ent.name}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={elimType}
                  onChange={(e) => setElimType(e.target.value as typeof elimType)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="INTERCOMPANY_REVENUE_EXPENSE">
                    Intercompany Revenue / Expense
                  </option>
                  <option value="INTERCOMPANY_RECEIVABLE_PAYABLE">
                    Intercompany Receivable / Payable
                  </option>
                  <option value="UNREALIZED_INVENTORY_PROFIT">
                    Unrealized Inventory Profit
                  </option>
                  <option value="INTERCOMPANY_DIVIDEND">
                    Intercompany Dividend
                  </option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={icAmountMajor}
                    onChange={(e) => setIcAmountMajor(e.target.value)}
                    placeholder={`Amount (${reportingCurrency})`}
                    className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                  <input
                    value={icDescription}
                    onChange={(e) => setIcDescription(e.target.value)}
                    placeholder="Description"
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <Button onClick={() => createIcMutation.mutate()}>
                  Record Elimination
                </Button>
              </div>
            )}
          </Panel>

          <Panel title="Intercompany Eliminations Log">
            <div className="space-y-2 text-xs">
              {(icQuery.data ?? []).map((ic) => (
                <div
                  key={ic.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      [{ic.eliminationType}] {ic.description}
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      {ic.currency} {formatMinor(ic.amountMinor)}
                    </div>
                  </div>
                  <Badge tone={ic.eliminated ? 'success' : 'neutral'}>
                    {ic.eliminated ? 'ELIMINATED' : 'PENDING'}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'report' ? (
        <Panel title={labels.reportTitle}>
          {!rep ? (
            <p className="text-xs text-slate-600">
              Select a consolidation group to generate the live group report.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 p-3">
                <div>
                  <div className="font-semibold text-slate-900">
                    {rep.groupName} ({rep.reportingCurrency} |{' '}
                    {rep.reportingFramework})
                  </div>
                  <div className="text-slate-500">
                    Report Date: {formatLocalizedDate('2026-12-01', uiLocale)} (
                    {uiLocale})
                  </div>
                </div>
                <Badge tone="success">FCTR: {rep.reportingCurrency} {formatMinor(rep.totalFctrMinor)}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.assets}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalAssetsMinor)}
                  </div>
                </div>
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.liabilities}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalLiabilitiesMinor)}
                  </div>
                </div>
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.equity}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalEquityMinor)}
                  </div>
                </div>
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.revenue}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalRevenueMinor)}
                  </div>
                </div>
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.expenses}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalExpensesMinor)}
                  </div>
                </div>
                <div className="rounded border border-slate-200 p-3">
                  <div className="text-slate-500">{labels.nci}</div>
                  <div className="font-semibold tabular-nums">
                    {rep.reportingCurrency} {formatMinor(rep.totalNciMinor)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-900">
                  Subsidiaries Breakdown (Separate Framework, Jurisdiction & Currency)
                </div>
                {rep.subsidiaries.map((sub) => (
                  <div
                    key={sub.entityId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2.5"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {sub.entityName} ({sub.consolidationMethod} —{' '}
                        {(sub.ownershipPctBps / 100).toFixed(0)}%)
                      </div>
                      <div className="text-slate-500">
                        Framework: {sub.accountingFramework} | Jurisdiction:{' '}
                        {sub.legalJurisdiction} | Base: {sub.baseCurrency} |
                        Branches: {sub.branchCount}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      Assets: {rep.reportingCurrency}{' '}
                      {formatMinor(sub.translatedAssetsMinor)} | Rev:{' '}
                      {rep.reportingCurrency}{' '}
                      {formatMinor(sub.translatedRevenueMinor)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
