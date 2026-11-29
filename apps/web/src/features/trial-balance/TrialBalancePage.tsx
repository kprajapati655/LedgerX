import { useQuery } from '@tanstack/react-query';
import { Scale } from 'lucide-react';
import { Badge, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

export function TrialBalancePage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();

  const tbQuery = useQuery({
    queryKey: ['trial-balance', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.getTrialBalance(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Accounting Engine · Phase 3"
          title="Trial Balance"
          description="Account-level opening, period movement, and closing debit/credit verification."
        />
        <Panel>
          <EmptyState
            icon={<Scale className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2 Setup"
            description="Sign in and select an active entity to inspect its Trial Balance."
          />
        </Panel>
      </div>
    );
  }

  const tb = tbQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Accounting Engine · ${activeEntity.code}`}
        title="Trial Balance"
        description={`Aggregated balances for ${activeEntity.legalName} (${activeEntity.baseCurrency}).`}
        actions={
          tb ? (
            <Badge tone={tb.isBalanced ? 'success' : 'error'}>
              {tb.isBalanced
                ? 'Balanced (Dr = Cr)'
                : `Out of Balance: ${formatMinor(tb.differenceMinor)}`}
            </Badge>
          ) : undefined
        }
      />

      <Panel title="Trial Balance Schedule">
        {!tb || tb.lines.length === 0 ? (
          <EmptyState
            icon={<Scale className="h-4 w-4" />}
            title="No posted balances yet"
            description="Post vouchers or configure opening balances in Chart of Accounts to populate the Trial Balance."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Code</th>
                  <th className="py-2 pr-3 font-medium">Account</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 text-right font-medium">Period Debit</th>
                  <th className="py-2 pr-3 text-right font-medium">Period Credit</th>
                  <th className="py-2 pr-3 text-right font-medium">Closing Debit</th>
                  <th className="py-2 text-right font-medium">Closing Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tb.lines.map((line) => (
                  <tr key={line.accountId}>
                    <td className="num-tabular py-2 pr-3 font-mono text-slate-800">
                      {line.code}
                    </td>
                    <td className="py-2 pr-3 font-medium text-slate-900">
                      {line.name}
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{line.type}</td>
                    <td className="num-tabular py-2 pr-3 text-right text-slate-700">
                      {line.periodDebitMinor > 0
                        ? formatMinor(line.periodDebitMinor)
                        : '—'}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-right text-slate-700">
                      {line.periodCreditMinor > 0
                        ? formatMinor(line.periodCreditMinor)
                        : '—'}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
                      {line.closingDebitMinor > 0
                        ? formatMinor(line.closingDebitMinor)
                        : '—'}
                    </td>
                    <td className="num-tabular py-2 text-right font-medium text-slate-900">
                      {line.closingCreditMinor > 0
                        ? formatMinor(line.closingCreditMinor)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 bg-slate-50 font-semibold">
                  <td colSpan={3} className="py-2.5 pr-3 text-slate-800">
                    Total ({activeEntity.baseCurrency})
                  </td>
                  <td className="num-tabular py-2.5 pr-3 text-right text-slate-900">
                    {formatMinor(tb.totalPeriodDebitMinor)}
                  </td>
                  <td className="num-tabular py-2.5 pr-3 text-right text-slate-900">
                    {formatMinor(tb.totalPeriodCreditMinor)}
                  </td>
                  <td className="num-tabular py-2.5 pr-3 text-right text-slate-900">
                    {formatMinor(tb.totalClosingDebitMinor)}
                  </td>
                  <td className="num-tabular py-2.5 text-right text-slate-900">
                    {formatMinor(tb.totalClosingCreditMinor)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
