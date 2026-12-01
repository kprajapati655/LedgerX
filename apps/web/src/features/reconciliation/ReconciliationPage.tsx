import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor } from '../../utils/money';

export function ReconciliationPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const queryClient = useQueryClient();

  const liveQuery = useQuery({
    queryKey: ['reconciliation-live', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.getLiveReconciliation(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const historyQuery = useQuery({
    queryKey: [
      'reconciliation-history',
      activeOrganisation?.id,
      activeEntity?.id,
    ],
    queryFn: () =>
      accountingService.listReconciliationHistory(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const recordMutation = useMutation({
    mutationFn: () =>
      accountingService.recordReconciliationRun(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          'reconciliation-history',
          activeOrganisation?.id,
          activeEntity?.id,
        ],
      });
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Financial Reporting · Phase 8"
          title="Cross-Statement Reconciliation"
          description="Mandatory cross-statement tie-outs, unmapped account detection, and disclosure completeness."
        />
        <Panel>
          <EmptyState
            icon={<ShieldAlert className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–7 Setup"
            description="Sign in and select an active entity to run cross-statement reconciliation checks."
          />
        </Panel>
      </div>
    );
  }

  const report = liveQuery.data;
  const history = historyQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Financial Reporting · ${activeEntity.code}`}
        title="Cross-Statement Reconciliation"
        description={`Verifies tie-outs across Trial Balance, Balance Sheet, P&L, OCI, Equity, Cash Flow, and Notes (${activeEntity.baseCurrency}).`}
        actions={
          <Button
            variant="primary"
            size="sm"
            disabled={recordMutation.isPending || !report}
            onClick={() => recordMutation.mutate()}
          >
            {recordMutation.isPending
              ? 'Recording...'
              : 'Record Reconciliation Snapshot'}
          </Button>
        }
      />

      {recordMutation.error && (
        <div
          role="alert"
          className="rounded border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          {recordMutation.error instanceof ApiError
            ? recordMutation.error.message
            : 'Failed to record snapshot'}
        </div>
      )}

      {!report ? (
        <Panel>
          <EmptyState
            title="Running reconciliation checks..."
            description="Evaluating cross-statement tie-outs and disclosure completeness."
          />
        </Panel>
      ) : (
        <>
          <Panel
            title="Release Readiness Gate"
            description="Statements must not be marked ready if mandatory validations fail"
            headerAction={
              <Badge tone={report.isReadyForRelease ? 'success' : 'error'}>
                {report.isReadyForRelease
                  ? 'Ready for Release'
                  : `Blocked (${report.failedCount} Failed)`}
              </Badge>
            }
          >
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                <span className="num-tabular font-semibold">
                  {report.passedCount} Passed
                </span>
              </div>
              <Badge tone={report.failedCount === 0 ? 'neutral' : 'error'}>
                {report.failedCount} Failed
              </Badge>
              <Badge tone={report.warningCount === 0 ? 'neutral' : 'warning'}>
                {report.warningCount} Warnings
              </Badge>
              <Badge
                tone={report.unmappedAccounts.length === 0 ? 'neutral' : 'warning'}
              >
                {report.unmappedAccounts.length} Unmapped Accounts (using fallback)
              </Badge>
            </div>
          </Panel>

          <Panel title="Cross-Statement Tie-Out Checks">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Check</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 pr-3 text-right font-medium">Expected</th>
                    <th className="py-2 pr-3 text-right font-medium">Actual</th>
                    <th className="py-2 pr-3 text-right font-medium">Diff</th>
                    <th className="py-2 font-medium">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.checks.map((c) => (
                    <tr key={c.code}>
                      <td className="py-2 pr-3 font-medium text-slate-900">
                        {c.title}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge
                          tone={
                            c.status === 'PASS'
                              ? 'success'
                              : c.status === 'WARN'
                                ? 'warning'
                                : 'error'
                          }
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="num-tabular py-2 pr-3 text-right text-slate-700">
                        {formatMinor(c.expectedMinor)}
                      </td>
                      <td className="num-tabular py-2 pr-3 text-right text-slate-700">
                        {formatMinor(c.actualMinor)}
                      </td>
                      <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
                        {formatMinor(c.differenceMinor)}
                      </td>
                      <td className="py-2 text-slate-600">{c.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel
              title="Unmapped Accounts"
              description="Accounts relying on automatic type inference instead of explicit AccountMapping"
            >
              {report.unmappedAccounts.length === 0 ? (
                <p className="text-xs text-slate-600">
                  All active trial balance accounts have explicit statement mappings.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 text-xs">
                  {report.unmappedAccounts.map((acc) => (
                    <li key={acc.accountId} className="py-1.5 text-slate-700">
                      <span className="font-mono font-medium">{acc.code}</span> ·{' '}
                      {acc.name}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title="Incomplete Disclosures"
              description="Recommended Notes to Accounts missing from DisclosureNote records"
            >
              {report.missingDisclosures.length === 0 ? (
                <p className="text-xs text-slate-600">
                  All checked disclosure notes are present.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {report.missingDisclosures.map((key) => (
                    <li key={key}>
                      <Badge tone="warning">Missing Note: {key}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Snapshot History">
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                No reconciliation snapshots recorded yet.
              </p>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Recorded At</th>
                    <th className="py-2 pr-3 font-medium">Release Gate</th>
                    <th className="py-2 pr-3 font-medium">Passed</th>
                    <th className="py-2 pr-3 font-medium">Failed</th>
                    <th className="py-2 font-medium">Warnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {history.map((run) => (
                    <tr key={run.id}>
                      <td className="num-tabular py-2 pr-3 text-slate-700">
                        {run.createdAt.slice(0, 19).replace('T', ' ')}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge tone={run.isReadyForRelease ? 'success' : 'error'}>
                          {run.isReadyForRelease ? 'Ready' : 'Blocked'}
                        </Badge>
                      </td>
                      <td className="num-tabular py-2 pr-3 text-slate-700">
                        {run.passedCount}
                      </td>
                      <td className="num-tabular py-2 pr-3 text-slate-700">
                        {run.failedCount}
                      </td>
                      <td className="num-tabular py-2 text-slate-700">
                        {run.warningCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
