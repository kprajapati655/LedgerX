import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import type { AccountTypeCode } from '@ledgerx/shared';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

export function ChartOfAccountsPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const queryClient = useQueryClient();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountTypeCode>('ASSET');
  const [parentId, setParentId] = useState('');
  const [isGroup, setIsGroup] = useState(false);
  const [openingMajor, setOpeningMajor] = useState('0.00');
  const [errorText, setErrorText] = useState<string | null>(null);

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const accounts = accountsQuery.data ?? [];
  const groupAccounts = accounts.filter((a) => a.isGroup);

  const seedMutation = useMutation({
    mutationFn: () =>
      accountingService.seedStarterAccounts(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    onSuccess: async () => {
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to seed accounts');
    },
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const openingMinor = parseMajorToMinor(openingMajor);
      if (Number.isNaN(openingMinor)) {
        throw new Error('Opening balance must be a valid amount (e.g., 1000.00)');
      }
      return accountingService.createAccount(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          code,
          name,
          type,
          parentId: parentId || null,
          isGroup,
          openingBalanceMinor: isGroup ? 0 : openingMinor,
        },
      );
    },
    onSuccess: async () => {
      setCode('');
      setName('');
      setOpeningMajor('0.00');
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof Error ? err.message : 'Failed to create account');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Accounting Engine · Phase 3"
          title="Chart of Accounts"
          description="Hierarchical general ledger accounts classified by Assets, Liabilities, Equity, Income, and Expenses."
        />
        <Panel>
          <EmptyState
            icon={<BookOpen className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2 Setup"
            description="Sign in and select an active organisation and entity in Administration before configuring the Chart of Accounts."
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Accounting Engine · ${activeEntity.code}`}
        title="Chart of Accounts"
        description={`Double-entry account hierarchy for ${activeEntity.legalName} (${activeEntity.baseCurrency}).`}
        actions={
          accounts.length === 0 ? (
            <Button
              variant="primary"
              size="sm"
              disabled={seedMutation.isPending}
              onClick={() => seedMutation.mutate()}
            >
              {seedMutation.isPending ? 'Seeding...' : 'Seed Starter Chart of Accounts'}
            </Button>
          ) : (
            <Badge tone="neutral">{accounts.length} accounts</Badge>
          )
        }
      />

      {errorText && (
        <div
          role="alert"
          className="rounded border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          {errorText}
        </div>
      )}

      <Panel title="Create Account">
        <form
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <div>
            <label className="block text-xs font-medium text-slate-700">Code</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="1150"
              required
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="HDFC Current Account"
              required
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AccountTypeCode)}
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="ASSET">ASSET</option>
              <option value="LIABILITY">LIABILITY</option>
              <option value="EQUITY">EQUITY</option>
              <option value="INCOME">INCOME</option>
              <option value="EXPENSE">EXPENSE</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Parent Group</label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
            >
              <option value="">None (Root)</option>
              {groupAccounts
                .filter((g) => g.type === type)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.code} · {g.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Opening ({activeEntity.baseCurrency})
            </label>
            <input
              value={openingMajor}
              onChange={(e) => setOpeningMajor(e.target.value)}
              disabled={isGroup}
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-sm disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-center justify-between sm:col-span-2 lg:col-span-6">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isGroup}
                onChange={(e) => setIsGroup(e.target.checked)}
              />
              Summary / Group Account (cannot post vouchers directly)
            </label>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? 'Creating...' : 'Add Account'}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Account Hierarchy">
        {accounts.length === 0 ? (
          <EmptyState
            title="Chart of Accounts is empty"
            description="Use 'Seed Starter Chart of Accounts' above or create individual accounts."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Code</th>
                  <th className="py-2 pr-3 font-medium">Account Name</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Normal</th>
                  <th className="py-2 pr-3 font-medium">Kind</th>
                  <th className="py-2 text-right font-medium">Opening Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {accounts.map((acc) => (
                  <tr key={acc.id} className={acc.isGroup ? 'bg-slate-50/70' : ''}>
                    <td className="num-tabular py-2 pr-3 font-mono font-medium text-slate-800">
                      {acc.code}
                    </td>
                    <td
                      className={`py-2 pr-3 ${
                        acc.isGroup ? 'font-semibold text-slate-900' : 'pl-4 text-slate-800'
                      }`}
                    >
                      {acc.name}
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{acc.type}</td>
                    <td className="py-2 pr-3 text-slate-600">{acc.normalBalance}</td>
                    <td className="py-2 pr-3">
                      <Badge tone={acc.isGroup ? 'neutral' : 'active'}>
                        {acc.isGroup ? 'Group' : 'Ledger'}
                      </Badge>
                    </td>
                    <td className="num-tabular py-2 text-right text-slate-800">
                      {acc.isGroup
                        ? '—'
                        : `${formatMinor(acc.openingBalanceMinor)} ${
                            acc.openingBalanceSide === 'DEBIT' ? 'Dr' : 'Cr'
                          }`}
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
