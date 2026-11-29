import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookText } from 'lucide-react';
import { Badge, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

export function GeneralLedgerPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const postableAccounts = (accountsQuery.data ?? []).filter((a) => !a.isGroup);
  const resolvedAccountId =
    selectedAccountId || postableAccounts[0]?.id || '';

  const ledgerQuery = useQuery({
    queryKey: [
      'ledger',
      activeOrganisation?.id,
      activeEntity?.id,
      resolvedAccountId,
    ],
    queryFn: () =>
      accountingService.getAccountLedger(
        activeOrganisation!.id,
        activeEntity!.id,
        resolvedAccountId,
      ),
    enabled: Boolean(
      isAuthenticated && activeOrganisation && activeEntity && resolvedAccountId,
    ),
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Accounting Engine · Phase 3"
          title="General Ledger"
          description="Chronological account movements with running balances and voucher references."
        />
        <Panel>
          <EmptyState
            icon={<BookText className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2 Setup"
            description="Sign in and select an active entity to inspect account ledgers."
          />
        </Panel>
      </div>
    );
  }

  const report = ledgerQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Accounting Engine · ${activeEntity.code}`}
        title="General Ledger"
        description={`Account-level running balances in ${activeEntity.baseCurrency}.`}
        actions={
          postableAccounts.length > 0 ? (
            <select
              aria-label="Select ledger account"
              value={resolvedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
            >
              {postableAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} · {acc.name}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {!report ? (
        <Panel>
          <EmptyState
            icon={<BookText className="h-4 w-4" />}
            title="No ledger accounts available"
            description="Create or seed Chart of Accounts and post vouchers to view General Ledger movements."
          />
        </Panel>
      ) : (
        <Panel
          title={`${report.account.code} · ${report.account.name}`}
          description={`Type: ${report.account.type} · Normal Balance: ${report.account.normalBalance}`}
          headerAction={
            <Badge tone="neutral">
              Closing: {formatMinor(report.closingBalanceMinor)}{' '}
              {report.closingBalanceSide === 'DEBIT' ? 'Dr' : 'Cr'}
            </Badge>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Voucher #</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Narration</th>
                  <th className="py-2 pr-3 text-right font-medium">Debit</th>
                  <th className="py-2 pr-3 text-right font-medium">Credit</th>
                  <th className="py-2 text-right font-medium">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-slate-50/70">
                  <td colSpan={6} className="py-2 pr-3 font-medium text-slate-700">
                    Opening Balance
                  </td>
                  <td className="num-tabular py-2 text-right font-semibold text-slate-900">
                    {formatMinor(report.openingBalanceMinor)}{' '}
                    {report.openingBalanceSide === 'DEBIT' ? 'Dr' : 'Cr'}
                  </td>
                </tr>

                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No posted ledger entries for this account.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row) => (
                    <tr key={row.entryId}>
                      <td className="num-tabular py-2 pr-3 text-slate-600">
                        {row.entryDate}
                      </td>
                      <td className="num-tabular py-2 pr-3 font-mono font-medium text-slate-900">
                        {row.voucherNumber}
                      </td>
                      <td className="py-2 pr-3 text-slate-600">{row.voucherType}</td>
                      <td className="py-2 pr-3 text-slate-800">{row.narration}</td>
                      <td className="num-tabular py-2 pr-3 text-right text-slate-900">
                        {row.debitMinor > 0 ? formatMinor(row.debitMinor) : '—'}
                      </td>
                      <td className="num-tabular py-2 pr-3 text-right text-slate-900">
                        {row.creditMinor > 0 ? formatMinor(row.creditMinor) : '—'}
                      </td>
                      <td className="num-tabular py-2 text-right font-medium text-slate-900">
                        {formatMinor(row.runningBalanceMinor)}{' '}
                        {row.runningBalanceSide === 'DEBIT' ? 'Dr' : 'Cr'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 bg-slate-50 font-semibold">
                  <td colSpan={4} className="py-2 pr-3 text-slate-700">
                    Period Totals &amp; Closing Balance
                  </td>
                  <td className="num-tabular py-2 pr-3 text-right text-slate-900">
                    {formatMinor(report.totalDebitMinor)}
                  </td>
                  <td className="num-tabular py-2 pr-3 text-right text-slate-900">
                    {formatMinor(report.totalCreditMinor)}
                  </td>
                  <td className="num-tabular py-2 text-right text-slate-900">
                    {formatMinor(report.closingBalanceMinor)}{' '}
                    {report.closingBalanceSide === 'DEBIT' ? 'Dr' : 'Cr'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
