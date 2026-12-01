import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers3 } from 'lucide-react';
import type {
  Ifrs18Category,
  Ifrs18ComparableSubtotal,
  Ifrs18LineItem,
} from '@ledgerx/reporting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

type Ifrs18Tab = 'statement' | 'classify' | 'mpms' | 'transition';

export function Ifrs18Page() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity, activePeriod } = useTenantContext();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<Ifrs18Tab>('statement');
  const [periodStartDate, setPeriodStartDate] = useState(
    activePeriod?.startDate ?? '2027-01-01',
  );
  const [earlyApplication, setEarlyApplication] = useState(false);
  const [transitionNotes, setTransitionNotes] = useState('');
  const [accountId, setAccountId] = useState('');
  const [category, setCategory] = useState<Ifrs18Category>('OPERATING');
  const [disaggregationGroup, setDisaggregationGroup] = useState('');
  const [mpmName, setMpmName] = useState('');
  const [mpmSubtotal, setMpmSubtotal] =
    useState<Ifrs18ComparableSubtotal>('OPERATING_PROFIT');
  const [adjLabel, setAdjLabel] = useState('');
  const [adjAmountMajor, setAdjAmountMajor] = useState('0.00');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const statementQuery = useQuery({
    queryKey: [
      'ifrs18-statement',
      activeOrganisation?.id,
      activeEntity?.id,
      periodStartDate,
    ],
    queryFn: () =>
      accountingService.getIfrs18Statement(
        activeOrganisation!.id,
        activeEntity!.id,
        periodStartDate,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const configMutation = useMutation({
    mutationFn: () =>
      accountingService.upsertIfrs18Config(
        activeOrganisation!.id,
        activeEntity!.id,
        { earlyApplication, transitionNotes },
      ),
    onSuccess: async () => {
      setErrorText(null);
      setFeedback('IFRS 18 transition & early application config saved.');
      await queryClient.invalidateQueries({
        queryKey: ['ifrs18-statement', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to save config');
    },
  });

  const classifyMutation = useMutation({
    mutationFn: () =>
      accountingService.upsertIfrs18Classification(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          accountId,
          category,
          disaggregationGroup: disaggregationGroup || null,
        },
      ),
    onSuccess: async () => {
      setDisaggregationGroup('');
      setErrorText(null);
      setFeedback('IFRS 18 account classification updated.');
      await queryClient.invalidateQueries({
        queryKey: ['ifrs18-statement', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to classify account');
    },
  });

  const mpmMutation = useMutation({
    mutationFn: () => {
      const amountMinor = parseMajorToMinor(adjAmountMajor);
      if (Number.isNaN(amountMinor)) {
        throw new Error('Adjustment amount must be a valid decimal');
      }
      return accountingService.createIfrs18Mpm(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          name: mpmName,
          comparableSubtotal: mpmSubtotal,
          adjustments: [
            {
              label: adjLabel,
              amountMinor,
              taxEffectMinor: 0,
              nciEffectMinor: 0,
            },
          ],
        },
      );
    },
    onSuccess: async () => {
      setMpmName('');
      setAdjLabel('');
      setAdjAmountMajor('0.00');
      setErrorText(null);
      setFeedback('Management-Defined Performance Measure (MPM) saved.');
      await queryClient.invalidateQueries({
        queryKey: ['ifrs18-statement', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof Error ? err.message : 'Failed to save MPM');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Standards & Formats · Phase 11"
          title="IFRS 18 Presentation Engine"
          description="Separate IFRS 18 Statement of Profit or Loss (Operating, Investing, Financing), MPM reconciliations, and 1 January 2027 transition tracking."
        />
        <Panel>
          <EmptyState
            icon={<Layers3 className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–7 Setup"
            description="Sign in and select an active entity to generate IFRS 18 categorized Profit or Loss statements and MPM reconciliations."
          />
        </Panel>
      </div>
    );
  }

  const pkg = statementQuery.data;
  const plAccounts = (accountsQuery.data ?? []).filter(
    (a) => !a.isGroup && (a.type === 'INCOME' || a.type === 'EXPENSE'),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`IFRS 18 Engine · ${activeEntity.code}`}
        title="IFRS 18 Presentation Engine"
        description={`Effective 1 January 2027 (with early application support) · Currency: ${activeEntity.baseCurrency}`}
        actions={
          pkg ? (
            <Badge
              tone={
                pkg.applicability.status === 'MANDATORY'
                  ? 'success'
                  : pkg.applicability.status === 'EARLY_APPLICATION'
                    ? 'active'
                    : 'warning'
              }
            >
              {pkg.applicability.status}
            </Badge>
          ) : undefined
        }
      />

      {feedback && (
        <div className="rounded border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          {feedback}
        </div>
      )}
      {errorText && (
        <div
          role="alert"
          className="rounded border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          {errorText}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex gap-1">
          {(
            [
              { id: 'statement', label: 'IFRS 18 Statement of P&L' },
              { id: 'classify', label: 'Category Classification' },
              { id: 'mpms', label: 'MPMs & Reconciliations' },
              { id: 'transition', label: 'Transition & 2027 Effective Date' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'border-[#1e3a5f] text-[#1e3a5f]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pb-2 text-xs">
          <label className="text-slate-500">Period Start:</label>
          <input
            type="date"
            value={periodStartDate}
            onChange={(e) => setPeriodStartDate(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
          />
        </div>
      </div>

      {tab === 'statement' && pkg && (
        <Panel
          title="Statement of Profit or Loss (IFRS 18 Categories)"
          description={pkg.applicability.explanation}
        >
          <div className="space-y-4 text-xs">
            <CategorySection title="1. Operating Category" items={pkg.operatingItems} />
            <SubtotalRow
              label="Operating Profit / (Loss)"
              amountMinor={pkg.operatingProfitMinor}
            />

            <CategorySection title="2. Investing Category" items={pkg.investingItems} />
            <SubtotalRow
              label="Profit Before Financing and Income Taxes"
              amountMinor={pkg.profitBeforeFinancingAndIncomeTaxesMinor}
            />

            <CategorySection title="3. Financing Category" items={pkg.financingItems} />
            <SubtotalRow
              label="Profit / (Loss) Before Tax"
              amountMinor={pkg.profitBeforeTaxMinor}
            />

            <CategorySection title="4. Income Taxes" items={pkg.incomeTaxItems} />
            <CategorySection
              title="5. Discontinued Operations"
              items={pkg.discontinuedItems}
            />
            <SubtotalRow
              label="Profit / (Loss) for the Year"
              amountMinor={pkg.profitForTheYearMinor}
            />
          </div>
        </Panel>
      )}

      {tab === 'classify' && (
        <Panel title="Assign Account to IFRS 18 Category & Disaggregation Group">
          <form
            className="grid grid-cols-1 gap-3 sm:grid-cols-4"
            onSubmit={(e) => {
              e.preventDefault();
              classifyMutation.mutate();
            }}
          >
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              required
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Select Income/Expense account...</option>
              {plAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Ifrs18Category)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="OPERATING">Operating</option>
              <option value="INVESTING">Investing</option>
              <option value="FINANCING">Financing</option>
              <option value="INCOME_TAXES">Income Taxes</option>
              <option value="DISCONTINUED_OPERATIONS">Discontinued Operations</option>
            </select>
            <input
              value={disaggregationGroup}
              onChange={(e) => setDisaggregationGroup(e.target.value)}
              placeholder="Disaggregation group (optional)"
              className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={classifyMutation.isPending}
            >
              Save Classification
            </Button>
          </form>
        </Panel>
      )}

      {tab === 'mpms' && (
        <div className="space-y-6">
          <Panel title="Define Management-Defined Performance Measure (MPM)">
            <form
              className="grid grid-cols-1 gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                mpmMutation.mutate();
              }}
            >
              <input
                value={mpmName}
                onChange={(e) => setMpmName(e.target.value)}
                placeholder="Adjusted Operating Profit"
                required
                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <select
                value={mpmSubtotal}
                onChange={(e) =>
                  setMpmSubtotal(e.target.value as Ifrs18ComparableSubtotal)
                }
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="OPERATING_PROFIT">Operating Profit</option>
                <option value="PROFIT_BEFORE_FINANCING_AND_TAX">
                  Profit Before Financing &amp; Tax
                </option>
                <option value="PROFIT_FOR_THE_YEAR">Profit for the Year</option>
              </select>
              <input
                value={adjLabel}
                onChange={(e) => setAdjLabel(e.target.value)}
                placeholder="Reconciling adjustment label"
                required
                className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  value={adjAmountMajor}
                  onChange={(e) => setAdjAmountMajor(e.target.value)}
                  className="num-tabular w-28 rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={mpmMutation.isPending}
                >
                  Add MPM
                </Button>
              </div>
            </form>
          </Panel>

          <Panel title="MPM Reconciliations">
            {!pkg || pkg.mpmReconciliations.length === 0 ? (
              <EmptyState
                title="No MPMs configured"
                description="Define an MPM above to generate IFRS 18 reconciliations from the nearest IFRS-defined subtotal."
              />
            ) : (
              <div className="space-y-4">
                {pkg.mpmReconciliations.map((mpm) => (
                  <div
                    key={mpm.id}
                    className="rounded border border-slate-200 bg-slate-50/60 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{mpm.name}</span>
                      <span className="num-tabular">
                        {formatMinor(mpm.mpmAmountMinor)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-500">
                      Comparable IFRS Subtotal ({mpm.comparableSubtotal}):{' '}
                      <span className="num-tabular font-medium text-slate-800">
                        {formatMinor(mpm.comparableSubtotalMinor)}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {tab === 'transition' && (
        <Panel
          title="IFRS 18 Effective Date (1 January 2027) & Early Application"
          description="Configure early adoption election and retrospective transition disclosures"
        >
          <form
            className="space-y-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              configMutation.mutate();
            }}
          >
            <label className="flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={earlyApplication}
                onChange={(e) => setEarlyApplication(e.target.checked)}
              />
              Elect Early Application prior to 1 January 2027
            </label>
            <textarea
              rows={3}
              value={transitionNotes}
              onChange={(e) => setTransitionNotes(e.target.value)}
              placeholder="Document retrospective restatement of comparative periods per IFRS 18 Appendix C..."
              className="block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={configMutation.isPending}
            >
              Save Transition Configuration
            </Button>
          </form>
        </Panel>
      )}
    </div>
  );
}

function CategorySection({
  title,
  items,
}: {
  title: string;
  items: readonly Ifrs18LineItem[];
}) {
  return (
    <div>
      <p className="font-semibold text-slate-800">{title}</p>
      {items.length === 0 ? (
        <p className="py-1 pl-3 text-slate-400">No items in this category.</p>
      ) : (
        <table className="mt-1 w-full border-collapse">
          <tbody className="divide-y divide-slate-200">
            {items.map((item) => (
              <tr key={item.accountId}>
                <td className="py-1.5 pl-3 pr-3 text-slate-700">
                  {item.code} · {item.name}
                </td>
                <td className="py-1.5 pr-3 text-slate-500">
                  {item.disaggregationGroup}
                </td>
                <td className="num-tabular py-1.5 text-right font-medium text-slate-900">
                  {formatMinor(item.netAmountMinor)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function SubtotalRow({
  label,
  amountMinor,
}: {
  label: string;
  amountMinor: number;
}) {
  return (
    <div className="flex items-center justify-between border-y border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-900">
      <span>{label}</span>
      <span className="num-tabular">{formatMinor(amountMinor)}</span>
    </div>
  );
}
