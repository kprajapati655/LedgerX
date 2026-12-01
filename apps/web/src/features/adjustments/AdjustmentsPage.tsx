import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, Play } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import type {
  AdjustmentTypeCode,
  DepreciationMethodCode,
} from '@ledgerx/shared';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

const ADJUSTMENT_TYPES: readonly AdjustmentTypeCode[] = [
  'DEPRECIATION',
  'AMORTISATION',
  'ACCRUAL',
  'PREPAYMENT',
  'PROVISION',
  'BAD_DEBTS',
  'ECL',
  'IMPAIRMENT',
  'INVENTORY',
  'DEFERRED_TAX',
  'CURRENT_TAX',
  'FOREIGN_EXCHANGE',
  'LEASE',
  'EMPLOYEE_BENEFITS',
  'FAIR_VALUE',
];

export function AdjustmentsPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity, activePeriod } = useTenantContext();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [adjustmentType, setAdjustmentType] =
    useState<AdjustmentTypeCode>('DEPRECIATION');
  const [method, setMethod] = useState<DepreciationMethodCode>('STRAIGHT_LINE');
  const [standardReference, setStandardReference] = useState('IAS 16 / Ind AS 16');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [totalMajor, setTotalMajor] = useState('12000.00');
  const [residualMajor, setResidualMajor] = useState('0.00');
  const [usefulLifePeriods, setUsefulLifePeriods] = useState('12');
  const [annualRatePercent, setAnnualRatePercent] = useState('15');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const schedulesQuery = useQuery({
    queryKey: ['adjustments', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAdjustmentSchedules(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const postableAccounts = (accountsQuery.data ?? []).filter(
    (a) => !a.isGroup && a.isActive,
  );
  const schedules = schedulesQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: () => {
      const totalMinor = parseMajorToMinor(totalMajor);
      const residualMinor = parseMajorToMinor(residualMajor);
      if (Number.isNaN(totalMinor) || Number.isNaN(residualMinor)) {
        throw new Error('Amounts must be valid decimal values');
      }
      const rateBps =
        adjustmentType === 'DEPRECIATION' && method === 'WRITTEN_DOWN_VALUE'
          ? Math.round(Number(annualRatePercent) * 100)
          : null;

      return accountingService.createAdjustmentSchedule(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          name,
          adjustmentType,
          method: adjustmentType === 'DEPRECIATION' ? method : null,
          standardReference: standardReference || null,
          debitAccountId,
          creditAccountId,
          totalAmountMinor: totalMinor,
          residualValueMinor: residualMinor,
          usefulLifePeriods: Number(usefulLifePeriods),
          annualRateBps: rateBps,
        },
      );
    },
    onSuccess: async (created) => {
      setName('');
      setErrorText(null);
      setFeedback(`Adjustment schedule "${created.name}" created.`);
      await queryClient.invalidateQueries({
        queryKey: ['adjustments', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(
        err instanceof Error ? err.message : 'Failed to create adjustment schedule',
      );
    },
  });

  const runMutation = useMutation({
    mutationFn: (scheduleId: string) => {
      if (!activePeriod) {
        throw new Error('Select an active accounting period first');
      }
      return accountingService.runAdjustmentForPeriod(
        activeOrganisation!.id,
        activeEntity!.id,
        scheduleId,
        {
          accountingPeriodId: activePeriod.id,
          entryDate: activePeriod.endDate,
        },
      );
    },
    onSuccess: async (updated) => {
      setErrorText(null);
      const latestRun = updated.runs[0];
      setFeedback(
        latestRun
          ? `Posted ${latestRun.voucherNumber} for ${latestRun.periodLabel} (${formatMinor(latestRun.amountMinor)}).`
          : 'Adjustment run posted.',
      );
      await queryClient.invalidateQueries({
        queryKey: ['adjustments', activeOrganisation?.id, activeEntity?.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['vouchers', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(
        err instanceof ApiError ? err.message : 'Failed to run period adjustment',
      );
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Accounting Engine · Phase 6"
          title="Accounting Adjustments"
          description="Depreciation, amortisation, accruals, prepayments, provisions, and ECL schedules."
        />
        <Panel>
          <EmptyState
            icon={<Calculator className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–3 Setup"
            description="Sign in and select an active organisation, entity, and Chart of Accounts before configuring adjustment schedules."
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Accounting Engine · ${activeEntity.code}`}
        title="Accounting Adjustments"
        description="Period-end adjustment schedules connected directly to ADJUSTMENT vouchers and General Ledger."
        actions={
          <Badge tone={activePeriod?.status === 'OPEN' ? 'success' : 'warning'}>
            {activePeriod
              ? `Period: ${activePeriod.label} (${activePeriod.status})`
              : 'No Period Configured'}
          </Badge>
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

      <Panel
        title="Create Adjustment Schedule"
        description="Configure Depreciation, Amortisation, Accruals, Prepayments, Provisions, or ECL"
      >
        <form
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Schedule Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Office Equipment Depreciation"
              required
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Adjustment Type
            </label>
            <select
              value={adjustmentType}
              onChange={(e) =>
                setAdjustmentType(e.target.value as AdjustmentTypeCode)
              }
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              {ADJUSTMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Standard Reference
            </label>
            <input
              value={standardReference}
              onChange={(e) => setStandardReference(e.target.value)}
              placeholder="IAS 16 / Ind AS 16"
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Debit Account
            </label>
            <select
              value={debitAccountId}
              onChange={(e) => setDebitAccountId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">Select debit account...</option>
              {postableAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Credit Account
            </label>
            <select
              value={creditAccountId}
              onChange={(e) => setCreditAccountId(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">Select credit account...</option>
              {postableAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Total Amount ({activeEntity.baseCurrency})
            </label>
            <input
              value={totalMajor}
              onChange={(e) => setTotalMajor(e.target.value)}
              required
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Residual Value ({activeEntity.baseCurrency})
            </label>
            <input
              value={residualMajor}
              onChange={(e) => setResidualMajor(e.target.value)}
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Useful Life (Periods)
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={usefulLifePeriods}
              onChange={(e) => setUsefulLifePeriods(e.target.value)}
              required
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-sm"
            />
          </div>

          {adjustmentType === 'DEPRECIATION' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Method
                </label>
                <select
                  value={method}
                  onChange={(e) =>
                    setMethod(e.target.value as DepreciationMethodCode)
                  }
                  className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="STRAIGHT_LINE">Straight-Line (SLM)</option>
                  <option value="WRITTEN_DOWN_VALUE">Written-Down Value (WDV)</option>
                </select>
              </div>

              {method === 'WRITTEN_DOWN_VALUE' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Annual Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    max={100}
                    step="0.01"
                    value={annualRatePercent}
                    onChange={(e) => setAnnualRatePercent(e.target.value)}
                    className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-sm"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex items-end sm:col-span-2 lg:col-span-4">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? 'Creating...' : 'Create Schedule'}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Adjustment Schedules">
        {schedules.length === 0 ? (
          <EmptyState
            title="No adjustment schedules configured"
            description="Create a schedule above to automate period-end depreciation, amortisation, accruals, prepayments, or provisions."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Schedule</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Dr / Cr Accounts</th>
                  <th className="py-2 pr-3 text-right font-medium">Total</th>
                  <th className="py-2 pr-3 text-right font-medium">Recognized</th>
                  <th className="py-2 pr-3 font-medium">Runs</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3">
                      <p className="font-medium text-slate-900">{s.name}</p>
                      {s.standardReference && (
                        <p className="text-[11px] text-slate-500">
                          {s.standardReference}
                        </p>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge tone="neutral">{s.adjustmentType}</Badge>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">
                      Dr {s.debitAccountCode} / Cr {s.creditAccountCode}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-right text-slate-900">
                      {formatMinor(s.totalAmountMinor)}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
                      {formatMinor(s.recognizedMinor)}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-slate-600">
                      {s.periodsRun} / {s.usefulLifePeriods}
                    </td>
                    <td className="py-2 text-right">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={!activePeriod || runMutation.isPending}
                        onClick={() => runMutation.mutate(s.id)}
                      >
                        <Play className="h-3 w-3" />
                        Run Period
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
