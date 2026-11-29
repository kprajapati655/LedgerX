import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import type { VoucherTypeCode } from '@ledgerx/shared';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

interface DraftLineRow {
  accountId: string;
  debitMajor: string;
  creditMajor: string;
  narration: string;
}

const VOUCHER_TYPES: readonly VoucherTypeCode[] = [
  'JOURNAL',
  'SALES',
  'PURCHASE',
  'RECEIPT',
  'PAYMENT',
  'CONTRA',
  'CASH',
  'BANK',
  'DEBIT_NOTE',
  'CREDIT_NOTE',
  'ADJUSTMENT',
  'OPENING_BALANCE',
];

export function VouchersPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity, activePeriod } = useTenantContext();
  const queryClient = useQueryClient();

  const [voucherType, setVoucherType] = useState<VoucherTypeCode>('JOURNAL');
  const [entryDate, setEntryDate] = useState('2026-04-01');
  const [narration, setNarration] = useState('');
  const [lines, setLines] = useState<DraftLineRow[]>([
    { accountId: '', debitMajor: '0.00', creditMajor: '0.00', narration: '' },
    { accountId: '', debitMajor: '0.00', creditMajor: '0.00', narration: '' },
  ]);
  const [errorText, setErrorText] = useState<string | null>(null);

  const accountsQuery = useQuery({
    queryKey: ['accounts', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listAccounts(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const vouchersQuery = useQuery({
    queryKey: ['vouchers', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listVouchers(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const postableAccounts = (accountsQuery.data ?? []).filter(
    (a) => !a.isGroup && a.isActive,
  );
  const vouchers = vouchersQuery.data ?? [];

  const totals = useMemo(() => {
    let debitMinor = 0;
    let creditMinor = 0;
    for (const line of lines) {
      const d = parseMajorToMinor(line.debitMajor);
      const c = parseMajorToMinor(line.creditMajor);
      if (!Number.isNaN(d)) debitMinor += d;
      if (!Number.isNaN(c)) creditMinor += c;
    }
    return {
      debitMinor,
      creditMinor,
      diffMinor: debitMinor - creditMinor,
      isBalanced: debitMinor > 0 && debitMinor === creditMinor,
    };
  }, [lines]);

  const createMutation = useMutation({
    mutationFn: () => {
      if (!activePeriod) {
        throw new Error('Select an active accounting period first');
      }
      return accountingService.createVoucher(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          accountingPeriodId: activePeriod.id,
          voucherType,
          entryDate,
          narration,
          lines: lines.map((l) => ({
            accountId: l.accountId,
            debitMinor: parseMajorToMinor(l.debitMajor),
            creditMinor: parseMajorToMinor(l.creditMajor),
            narration: l.narration || undefined,
          })),
        },
      );
    },
    onSuccess: async () => {
      setNarration('');
      setLines([
        { accountId: '', debitMajor: '0.00', creditMajor: '0.00', narration: '' },
        { accountId: '', debitMajor: '0.00', creditMajor: '0.00', narration: '' },
      ]);
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['vouchers', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof Error ? err.message : 'Failed to create voucher');
    },
  });

  const postMutation = useMutation({
    mutationFn: (voucherId: string) =>
      accountingService.postVoucher(
        activeOrganisation!.id,
        activeEntity!.id,
        voucherId,
      ),
    onSuccess: async () => {
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['vouchers', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to post voucher');
    },
  });

  const reverseMutation = useMutation({
    mutationFn: (voucherId: string) =>
      accountingService.reverseVoucher(
        activeOrganisation!.id,
        activeEntity!.id,
        voucherId,
        {
          entryDate: activePeriod?.startDate ?? entryDate,
          accountingPeriodId: activePeriod!.id,
        },
      ),
    onSuccess: async () => {
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['vouchers', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to reverse voucher');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Accounting Engine · Phase 3"
          title="Vouchers & Journal Entries"
          description="Double-entry voucher composer with strict TOTAL DEBIT = TOTAL CREDIT validation."
        />
        <Panel>
          <EmptyState
            icon={<FileText className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2 Setup"
            description="Sign in and select an active organisation, entity, and financial period before recording vouchers."
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Accounting Engine · ${activeEntity.code}`}
        title="Vouchers & Journal Entries"
        description="Draft, validate, post, and reverse double-entry vouchers."
        actions={
          <Badge tone={activePeriod?.status === 'OPEN' ? 'success' : 'warning'}>
            {activePeriod
              ? `Period: ${activePeriod.label} (${activePeriod.status})`
              : 'No Period Configured'}
          </Badge>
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

      <Panel
        title="New Double-Entry Voucher"
        description="Draft vouchers require TOTAL DEBIT = TOTAL CREDIT and an OPEN accounting period"
        headerAction={
          <Badge tone={totals.isBalanced ? 'success' : 'warning'}>
            {totals.isBalanced
              ? 'Balanced'
              : `Difference: ${formatMinor(Math.abs(totals.diffMinor))}`}
          </Badge>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Voucher Type
              </label>
              <select
                value={voucherType}
                onChange={(e) => setVoucherType(e.target.value as VoucherTypeCode)}
                className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
              >
                {VOUCHER_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Entry Date
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
                className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Narration
              </label>
              <input
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Describe transaction purpose and reference"
                required
                className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Ledger Account</th>
                  <th className="py-2 pr-2 font-medium">Line Narration</th>
                  <th className="py-2 pr-2 text-right font-medium">
                    Debit ({activeEntity.baseCurrency})
                  </th>
                  <th className="py-2 pr-2 text-right font-medium">
                    Credit ({activeEntity.baseCurrency})
                  </th>
                  <th className="py-2 text-right font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {lines.map((line, index) => (
                  <tr key={index}>
                    <td className="py-2 pr-2">
                      <select
                        value={line.accountId}
                        onChange={(e) => {
                          const next = [...lines];
                          next[index] = { ...line, accountId: e.target.value };
                          setLines(next);
                        }}
                        required
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="">Select account...</option>
                        {postableAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.code} · {acc.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        value={line.narration}
                        onChange={(e) => {
                          const next = [...lines];
                          next[index] = { ...line, narration: e.target.value };
                          setLines(next);
                        }}
                        placeholder="Optional line note"
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        value={line.debitMajor}
                        onChange={(e) => {
                          const next = [...lines];
                          next[index] = { ...line, debitMajor: e.target.value };
                          setLines(next);
                        }}
                        className="num-tabular w-28 rounded border border-slate-300 px-2 py-1 text-right text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        value={line.creditMajor}
                        onChange={(e) => {
                          const next = [...lines];
                          next[index] = { ...line, creditMajor: e.target.value };
                          setLines(next);
                        }}
                        className="num-tabular w-28 rounded border border-slate-300 px-2 py-1 text-right text-xs"
                      />
                    </td>
                    <td className="py-2 text-right">
                      {lines.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLines(lines.filter((_, i) => i !== index))
                          }
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-700"
                          aria-label="Remove line"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-300 bg-slate-50 font-semibold">
                  <td colSpan={2} className="py-2 pr-2 text-slate-700">
                    Totals
                  </td>
                  <td className="num-tabular py-2 pr-2 text-right text-slate-900">
                    {formatMinor(totals.debitMinor)}
                  </td>
                  <td className="num-tabular py-2 pr-2 text-right text-slate-900">
                    {formatMinor(totals.creditMinor)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setLines([
                  ...lines,
                  { accountId: '', debitMajor: '0.00', creditMajor: '0.00', narration: '' },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Line
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!totals.isBalanced || createMutation.isPending || !activePeriod}
            >
              {createMutation.isPending ? 'Saving Draft...' : 'Save Draft Voucher'}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Voucher Register">
        {vouchers.length === 0 ? (
          <EmptyState
            title="No vouchers recorded"
            description="Create a balanced draft voucher above, then post it to update the General Ledger and Trial Balance."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Voucher #</th>
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Narration</th>
                  <th className="py-2 pr-3 text-right font-medium">Amount</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="num-tabular py-2 pr-3 font-mono font-medium text-slate-900">
                      {v.voucherNumber}
                    </td>
                    <td className="num-tabular py-2 pr-3 text-slate-600">
                      {v.entryDate}
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{v.voucherType}</td>
                    <td className="py-2 pr-3 text-slate-800">{v.narration}</td>
                    <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
                      {formatMinor(v.totalDebitMinor)}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge
                        tone={
                          v.status === 'POSTED'
                            ? 'success'
                            : v.status === 'DRAFT'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {v.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-right">
                      {v.status === 'DRAFT' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => postMutation.mutate(v.id)}
                        >
                          <Send className="h-3 w-3" />
                          Post
                        </Button>
                      )}
                      {v.status === 'POSTED' && activePeriod && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => reverseMutation.mutate(v.id)}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reverse
                        </Button>
                      )}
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
