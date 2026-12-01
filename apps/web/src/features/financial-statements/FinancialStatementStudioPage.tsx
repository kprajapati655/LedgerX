import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileSpreadsheet } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CATEGORY_LABELS,
  type StatementLineCategory,
} from '@ledgerx/reporting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor } from '../../utils/money';

type StudioTab =
  | 'balance-sheet'
  | 'profit-loss'
  | 'equity'
  | 'cash-flow'
  | 'notes'
  | 'mappings';

const TABS: readonly { id: StudioTab; label: string }[] = [
  { id: 'balance-sheet', label: 'Balance Sheet' },
  { id: 'profit-loss', label: 'Profit & Loss + OCI' },
  { id: 'equity', label: 'Changes in Equity' },
  { id: 'cash-flow', label: 'Cash Flow' },
  { id: 'notes', label: 'Notes to Accounts' },
  { id: 'mappings', label: 'Account Mappings' },
];

export function FinancialStatementStudioPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<StudioTab>('balance-sheet');
  const [mapAccountId, setMapAccountId] = useState('');
  const [mapCategory, setMapCategory] = useState<StatementLineCategory>('BS_OTHER_ASSETS');
  const [mapNoteNumber, setMapNoteNumber] = useState('');
  const [noteKey, setNoteKey] = useState('ACCOUNTING_POLICIES');
  const [noteTitle, setNoteTitle] = useState('Significant Accounting Policies');
  const [noteContent, setNoteContent] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const studioQuery = useQuery({
    queryKey: ['studio', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.getFinancialStatementStudio(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const mappingsQuery = useQuery({
    queryKey: ['mappings', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccountMappings(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const reconciliationQuery = useQuery({
    queryKey: ['reconciliation-live', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.getLiveReconciliation(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const upsertMappingMutation = useMutation({
    mutationFn: () =>
      accountingService.upsertAccountMapping(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          accountId: mapAccountId,
          lineCategory: mapCategory,
          noteNumber: mapNoteNumber || null,
          displayOrder: 0,
        },
      ),
    onSuccess: async () => {
      setErrorText(null);
      setFeedback('Account mapping saved.');
      await queryClient.invalidateQueries({
        queryKey: ['mappings', activeOrganisation?.id, activeEntity?.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ['studio', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof ApiError ? err.message : 'Failed to save mapping');
    },
  });

  const upsertNoteMutation = useMutation({
    mutationFn: () =>
      accountingService.upsertDisclosureNote(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          noteKey,
          title: noteTitle,
          content: noteContent,
        },
      ),
    onSuccess: async () => {
      setNoteContent('');
      setErrorText(null);
      setFeedback('Disclosure note saved.');
      await queryClient.invalidateQueries({
        queryKey: ['studio', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof ApiError ? err.message : 'Failed to save note');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Financial Reporting · Phase 7"
          title="Financial Statement Studio"
          description="Statement of Financial Position, Profit & Loss + OCI, Changes in Equity, Cash Flow, and Notes."
        />
        <Panel>
          <EmptyState
            icon={<FileSpreadsheet className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–3 Setup"
            description="Sign in and select an active entity with posted ledger entries to generate financial statements."
          />
        </Panel>
      </div>
    );
  }

  const studio = studioQuery.data;
  const reconciliation = reconciliationQuery.data;
  const postableAccounts = (accountsQuery.data ?? []).filter((a) => !a.isGroup);
  const mappings = mappingsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Financial Reporting · ${activeEntity.code}`}
        title="Financial Statement Studio"
        description={`${activeEntity.legalName} · Framework: ${activeEntity.accountingFramework} · Currency: ${activeEntity.baseCurrency}`}
        actions={
          <div className="flex items-center gap-2">
            {reconciliation && (
              <Link to="/modules/reconciliation">
                <Badge tone={reconciliation.isReadyForRelease ? 'success' : 'error'}>
                  {reconciliation.isReadyForRelease
                    ? 'Reconciliation: Ready'
                    : `Reconciliation: Blocked (${reconciliation.failedCount} Failed)`}
                </Badge>
              </Link>
            )}
            {studio && (
              <Badge tone={studio.balanceSheet.isBalanced ? 'success' : 'error'}>
                {studio.balanceSheet.isBalanced
                  ? 'Statements Balanced'
                  : `Imbalance: ${formatMinor(studio.balanceSheet.differenceMinor)}`}
              </Badge>
            )}
          </div>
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

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#1e3a5f] text-[#1e3a5f]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!studio ? (
        <Panel>
          <EmptyState
            title="Generating financial statements..."
            description="Loading trial balance and account mappings."
          />
        </Panel>
      ) : (
        <>
          {activeTab === 'balance-sheet' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Panel
                title="Assets"
                headerAction={
                  <span className="num-tabular text-xs font-semibold text-slate-900">
                    {formatMinor(studio.balanceSheet.totalAssetsMinor)}
                  </span>
                }
              >
                <StatementTable lines={studio.balanceSheet.assetLines} emptyText="No asset balances recorded." />
              </Panel>

              <Panel
                title="Equity & Liabilities"
                headerAction={
                  <span className="num-tabular text-xs font-semibold text-slate-900">
                    {formatMinor(studio.balanceSheet.totalEquityAndLiabilitiesMinor)}
                  </span>
                }
              >
                <div className="space-y-4">
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Equity
                    </p>
                    <StatementTable lines={studio.balanceSheet.equityLines} emptyText="No equity balances." />
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Liabilities
                    </p>
                    <StatementTable lines={studio.balanceSheet.liabilityLines} emptyText="No liability balances." />
                  </div>
                </div>
              </Panel>
            </div>
          )}

          {activeTab === 'profit-loss' && (
            <Panel
              title="Statement of Profit & Loss and Other Comprehensive Income"
              headerAction={
                <Badge tone="neutral">
                  Net Profit: {formatMinor(studio.profitAndLoss.profitForTheYearMinor)}
                </Badge>
              }
            >
              <div className="space-y-5 text-xs">
                <StatementTable lines={studio.profitAndLoss.revenueLines} emptyText="No revenue recorded." />
                <StatementTable lines={studio.profitAndLoss.otherIncomeLines} emptyText="No other income recorded." />
                <StatementTable lines={studio.profitAndLoss.expenseLines} emptyText="No expenses recorded." />
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 font-semibold text-slate-900">
                  <span>Profit Before Tax</span>
                  <span className="num-tabular text-right">
                    {formatMinor(studio.profitAndLoss.profitBeforeTaxMinor)}
                  </span>
                  <span>Tax Expense</span>
                  <span className="num-tabular text-right">
                    {formatMinor(studio.profitAndLoss.taxExpenseMinor)}
                  </span>
                  <span>Profit for the Year</span>
                  <span className="num-tabular text-right">
                    {formatMinor(studio.profitAndLoss.profitForTheYearMinor)}
                  </span>
                  <span>Total Other Comprehensive Income</span>
                  <span className="num-tabular text-right">
                    {formatMinor(studio.profitAndLoss.totalOciMinor)}
                  </span>
                  <span className="border-t border-slate-300 pt-2">
                    Total Comprehensive Income
                  </span>
                  <span className="num-tabular border-t border-slate-300 pt-2 text-right">
                    {formatMinor(studio.profitAndLoss.totalComprehensiveIncomeMinor)}
                  </span>
                </div>
              </div>
            </Panel>
          )}

          {activeTab === 'equity' && (
            <Panel
              title="Statement of Changes in Equity"
              headerAction={
                <Badge tone={studio.changesInEquity.isReconciled ? 'success' : 'error'}>
                  {studio.changesInEquity.isReconciled ? 'Reconciled' : 'Mismatch'}
                </Badge>
              }
            >
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-slate-600">Opening Equity</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.openingEquityMinor)}
                </span>
                <span className="text-slate-600">Share Capital Movements</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.shareCapitalMovementMinor)}
                </span>
                <span className="text-slate-600">Profit for the Year</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.profitForTheYearMinor)}
                </span>
                <span className="text-slate-600">Other Comprehensive Income</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.ociMinor)}
                </span>
                <span className="text-slate-600">Less: Dividends</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.dividendsMinor)}
                </span>
                <span className="text-slate-600">Other Movements</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.changesInEquity.otherMovementsMinor)}
                </span>
                <span className="border-t border-slate-300 pt-2 font-semibold text-slate-900">
                  Closing Equity
                </span>
                <span className="num-tabular border-t border-slate-300 pt-2 text-right font-semibold text-slate-900">
                  {formatMinor(studio.changesInEquity.closingEquityMinor)}
                </span>
              </div>
            </Panel>
          )}

          {activeTab === 'cash-flow' && (
            <Panel
              title="Cash Flow Statement (Indirect Method)"
              headerAction={
                <Badge tone={studio.cashFlow.isReconciled ? 'success' : 'error'}>
                  {studio.cashFlow.isReconciled ? 'Cash Reconciled' : 'Mismatch'}
                </Badge>
              }
            >
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-slate-600">Profit Before Tax</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.cashFlow.profitBeforeTaxMinor)}
                </span>
                <span className="text-slate-600">Non-Cash Adjustments (Depreciation)</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.cashFlow.nonCashAdjustmentsMinor)}
                </span>
                <span className="text-slate-600">Working Capital Changes</span>
                <span className="num-tabular text-right font-medium">
                  {formatMinor(studio.cashFlow.workingCapitalChangesMinor)}
                </span>
                <span className="font-semibold text-slate-900">
                  Net Cash from Operating Activities
                </span>
                <span className="num-tabular text-right font-semibold text-slate-900">
                  {formatMinor(studio.cashFlow.operatingCashFlowMinor)}
                </span>
                <span className="font-semibold text-slate-900">
                  Net Cash from Investing Activities
                </span>
                <span className="num-tabular text-right font-semibold text-slate-900">
                  {formatMinor(studio.cashFlow.investingCashFlowMinor)}
                </span>
                <span className="font-semibold text-slate-900">
                  Net Cash from Financing Activities
                </span>
                <span className="num-tabular text-right font-semibold text-slate-900">
                  {formatMinor(studio.cashFlow.financingCashFlowMinor)}
                </span>
                <span className="border-t border-slate-200 pt-2 text-slate-600">
                  Opening Cash &amp; Equivalents
                </span>
                <span className="num-tabular border-t border-slate-200 pt-2 text-right font-medium">
                  {formatMinor(studio.cashFlow.openingCashMinor)}
                </span>
                <span className="border-t border-slate-300 pt-2 font-semibold text-slate-900">
                  Closing Cash &amp; Equivalents
                </span>
                <span className="num-tabular border-t border-slate-300 pt-2 text-right font-semibold text-slate-900">
                  {formatMinor(studio.cashFlow.closingCashMinor)}
                </span>
              </div>
            </Panel>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-6">
              <Panel title="Add or Update Disclosure Note">
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    upsertNoteMutation.mutate();
                  }}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Note Key
                      </label>
                      <input
                        value={noteKey}
                        onChange={(e) => setNoteKey(e.target.value)}
                        required
                        className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Title
                      </label>
                      <input
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        required
                        className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Disclosure Narrative
                    </label>
                    <textarea
                      rows={3}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={upsertNoteMutation.isPending}
                  >
                    Save Disclosure Note
                  </Button>
                </form>
              </Panel>

              <Panel title="Notes to Accounts">
                <div className="space-y-4">
                  {studio.notes.map((note) => (
                    <div
                      key={note.noteKey}
                      className="rounded border border-slate-200 bg-slate-50/60 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {note.title}
                        </h3>
                        {note.accounts.length > 0 && (
                          <span className="num-tabular text-xs font-semibold text-slate-900">
                            {formatMinor(note.totalMinor)}
                          </span>
                        )}
                      </div>
                      {note.narrative && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-700">
                          {note.narrative}
                        </p>
                      )}
                      {note.accounts.length > 0 && (
                        <ul className="mt-2 divide-y divide-slate-200 text-xs">
                          {note.accounts.map((acc) => (
                            <li
                              key={acc.accountId}
                              className="flex justify-between py-1.5"
                            >
                              <span className="text-slate-700">
                                {acc.code} · {acc.name}
                              </span>
                              <span className="num-tabular font-medium text-slate-900">
                                {formatMinor(acc.amountMinor)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          )}

          {activeTab === 'mappings' && (
            <Panel
              title="Account-to-Statement Line Mappings"
              description="Override default category inference for any Chart of Accounts ledger"
            >
              <form
                className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  upsertMappingMutation.mutate();
                }}
              >
                <select
                  value={mapAccountId}
                  onChange={(e) => setMapAccountId(e.target.value)}
                  required
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Select account...</option>
                  {postableAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} · {acc.name}
                    </option>
                  ))}
                </select>
                <select
                  value={mapCategory}
                  onChange={(e) =>
                    setMapCategory(e.target.value as StatementLineCategory)
                  }
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {(Object.keys(CATEGORY_LABELS) as StatementLineCategory[]).map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ),
                  )}
                </select>
                <input
                  value={mapNoteNumber}
                  onChange={(e) => setMapNoteNumber(e.target.value)}
                  placeholder="Note # (optional)"
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={upsertMappingMutation.isPending}
                >
                  Save Mapping
                </Button>
              </form>

              {mappings.length === 0 ? (
                <EmptyState
                  title="Using automatic account-type classification"
                  description="No explicit overrides configured. Add a mapping above to assign an account to a specific statement line."
                />
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Account</th>
                      <th className="py-2 pr-3 font-medium">Line Category</th>
                      <th className="py-2 font-medium">Note #</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {mappings.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2 pr-3 font-medium text-slate-900">
                          {m.accountCode} · {m.accountName}
                        </td>
                        <td className="py-2 pr-3 text-slate-700">
                          {CATEGORY_LABELS[m.lineCategory as StatementLineCategory] ??
                            m.lineCategory}
                        </td>
                        <td className="py-2 text-slate-600">{m.noteNumber ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

function StatementTable({
  lines,
  emptyText,
}: {
  lines: readonly { category: string; label: string; noteNumber: string | null; amountMinor: number }[];
  emptyText: string;
}) {
  if (lines.length === 0) {
    return <p className="text-xs text-slate-500">{emptyText}</p>;
  }

  return (
    <table className="w-full border-collapse text-left text-xs">
      <tbody className="divide-y divide-slate-200">
        {lines.map((line, idx) => (
          <tr key={`${line.category}-${idx}`}>
            <td className="py-2 pr-3 text-slate-800">{line.label}</td>
            <td className="py-2 pr-3 text-slate-500">
              {line.noteNumber ? `Note ${line.noteNumber}` : ''}
            </td>
            <td className="num-tabular py-2 text-right font-medium text-slate-900">
              {formatMinor(line.amountMinor)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
