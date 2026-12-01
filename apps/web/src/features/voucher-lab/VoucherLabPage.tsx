import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileCheck2, Send } from 'lucide-react';
import {
  STARTER_VOUCHER_LAB_SCENARIOS,
  type SourceDocumentType,
  type VoucherLabMode,
} from '@ledgerx/accounting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

const DOCUMENT_TYPES: readonly SourceDocumentType[] = [
  'SALES_INVOICE',
  'PURCHASE_INVOICE',
  'RECEIPT',
  'PAYMENT',
  'BANK_STATEMENT',
  'EXPENSE_BILL',
  'FIXED_ASSET_INVOICE',
  'CREDIT_NOTE',
  'DEBIT_NOTE',
  'LOAN_AGREEMENT',
  'PAYROLL_DOCUMENT',
  'CONTRACT',
];

const LAB_MODES: readonly VoucherLabMode[] = [
  'GUIDED',
  'PRACTICE',
  'EXAMINATION',
  'PROFESSIONAL',
  'CASE_STUDY',
];

export function VoucherLabPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity, activePeriod } = useTenantContext();
  const queryClient = useQueryClient();

  const [labMode, setLabMode] = useState<VoucherLabMode>('GUIDED');
  const [docType, setDocType] = useState<SourceDocumentType>('SALES_INVOICE');
  const [docNumber, setDocNumber] = useState('INV-2026-0101');
  const [counterparty, setCounterparty] = useState('Apex Retail Ltd');
  const [docDate, setDocDate] = useState('2026-04-15');
  const [subtotalMajor, setSubtotalMajor] = useState('10000.00');
  const [taxMajor, setTaxMajor] = useState('1800.00');
  const [debitAccountId, setDebitAccountId] = useState('');
  const [creditAccountId, setCreditAccountId] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const docsQuery = useQuery({
    queryKey: ['voucher-lab-docs', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listSourceDocuments(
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

  const createDocMutation = useMutation({
    mutationFn: () => {
      const subtotalMinor = parseMajorToMinor(subtotalMajor);
      const taxMinor = parseMajorToMinor(taxMajor);
      if (Number.isNaN(subtotalMinor) || Number.isNaN(taxMinor)) {
        throw new Error('Subtotal and tax must be valid decimal amounts');
      }
      return accountingService.createSourceDocument(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          documentType: docType,
          labMode,
          documentNumber: docNumber,
          counterparty,
          documentDate: docDate,
          currency: activeEntity!.baseCurrency,
          subtotalMinor,
          taxMinor,
        },
      );
    },
    onSuccess: async (doc) => {
      setErrorText(null);
      setFeedback(
        `Source document ${doc.documentNumber} extracted (verification required before posting).`,
      );
      await queryClient.invalidateQueries({
        queryKey: ['voucher-lab-docs', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof Error ? err.message : 'Failed to extract document');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (doc: {
      id: string;
      documentNumber: string;
      counterparty: string;
      subtotalMinor: number;
      taxMinor: number;
    }) =>
      accountingService.verifySourceDocument(
        activeOrganisation!.id,
        activeEntity!.id,
        doc.id,
        {
          documentNumber: doc.documentNumber,
          counterparty: doc.counterparty,
          subtotalMinor: doc.subtotalMinor,
          taxMinor: doc.taxMinor,
        },
      ),
    onSuccess: async (doc) => {
      setErrorText(null);
      setFeedback(`Extraction verified for ${doc.documentNumber}. Ready to post.`);
      await queryClient.invalidateQueries({
        queryKey: ['voucher-lab-docs', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Verification failed');
    },
  });

  const postMutation = useMutation({
    mutationFn: (doc: {
      id: string;
      documentNumber: string;
      documentDate: string;
      totalMinor: number;
    }) => {
      if (!activePeriod) {
        throw new Error('Select an active accounting period first');
      }
      if (!debitAccountId || !creditAccountId) {
        throw new Error('Select both Debit and Credit ledger accounts to post');
      }
      return accountingService.postSourceDocument(
        activeOrganisation!.id,
        activeEntity!.id,
        doc.id,
        {
          accountingPeriodId: activePeriod.id,
          voucherType: 'JOURNAL',
          entryDate: doc.documentDate,
          narration: `Voucher Lab posting for ${doc.documentNumber}`,
          lines: [
            {
              accountId: debitAccountId,
              debitMinor: doc.totalMinor,
              creditMinor: 0,
            },
            {
              accountId: creditAccountId,
              debitMinor: 0,
              creditMinor: doc.totalMinor,
            },
          ],
        },
      );
    },
    onSuccess: async (doc) => {
      setErrorText(null);
      setFeedback(`Posted ${doc.documentNumber} to Vouchers and General Ledger.`);
      await queryClient.invalidateQueries({
        queryKey: ['voucher-lab-docs', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof Error ? err.message : 'Posting failed');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Document & Voucher Lab · Phase 12"
          title="Source Document Simulator & Voucher Lab"
          description="Practical source-to-ledger simulation across 12 document types and 5 learning/professional modes."
        />
        <Panel>
          <EmptyState
            icon={<FileCheck2 className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–3 Setup"
            description="Sign in and select an active entity before running Source Document extractions and Voucher Lab postings."
          />
        </Panel>
      </div>
    );
  }

  const docs = docsQuery.data ?? [];
  const postableAccounts = (accountsQuery.data ?? []).filter(
    (a) => !a.isGroup && a.isActive,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Voucher Lab · ${activeEntity.code}`}
        title="Source Document Simulator & Voucher Lab"
        description="Document → Extraction → Verification Gate → Treatment → Journal → Posting → Audit Trail"
        actions={<Badge tone="active">Mode: {labMode}</Badge>}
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
        title="1. Select Mode & Starter Simulation Scenario"
        description="Guided, Practice, Examination, Professional, and Case Study modes"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {LAB_MODES.map((m) => (
            <Button
              key={m}
              size="sm"
              variant={labMode === m ? 'primary' : 'secondary'}
              onClick={() => setLabMode(m)}
            >
              {m}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {STARTER_VOUCHER_LAB_SCENARIOS.map((sc) => (
            <div
              key={sc.id}
              className="rounded border border-slate-200 bg-slate-50/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{sc.title}</span>
                <Badge tone="neutral">{sc.standardReference}</Badge>
              </div>
              <p className="mt-1.5 text-slate-600">
                {sc.extractedDraft.suggestedTreatment}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  setDocType(sc.documentType);
                  setLabMode(sc.recommendedMode);
                  setDocNumber(sc.extractedDraft.documentNumber);
                  setCounterparty(sc.extractedDraft.counterparty);
                  setDocDate(sc.extractedDraft.documentDate);
                  setSubtotalMajor(
                    (sc.extractedDraft.subtotalMinor / 100).toFixed(2),
                  );
                  setTaxMajor((sc.extractedDraft.taxMinor / 100).toFixed(2));
                }}
              >
                Load Scenario
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="2. Simulate Source Document Extraction"
        description="Extracted financial values are flagged unverified until explicitly confirmed"
      >
        <form
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            createDocMutation.mutate();
          }}
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Document Type
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as SourceDocumentType)}
              className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Document #
            </label>
            <input
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Counterparty
            </label>
            <input
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              required
              className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Subtotal ({activeEntity.baseCurrency})
            </label>
            <input
              value={subtotalMajor}
              onChange={(e) => setSubtotalMajor(e.target.value)}
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Tax ({activeEntity.baseCurrency})
            </label>
            <input
              value={taxMajor}
              onChange={(e) => setTaxMajor(e.target.value)}
              className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-6">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={createDocMutation.isPending}
            >
              Extract Source Document
            </Button>
          </div>
        </form>
      </Panel>

      <Panel
        title="3. Extraction Verification & Double-Entry Posting"
        description="Posting is blocked until extracted figures are explicitly verified"
      >
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            aria-label="Debit account for posting"
            value={debitAccountId}
            onChange={(e) => setDebitAccountId(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">Select Debit Account for posting...</option>
            {postableAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} · {a.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Credit account for posting"
            value={creditAccountId}
            onChange={(e) => setCreditAccountId(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">Select Credit Account for posting...</option>
            {postableAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} · {a.name}
              </option>
            ))}
          </select>
        </div>

        {docs.length === 0 ? (
          <EmptyState
            title="No source documents in Voucher Lab"
            description="Extract a source document above to begin the verification and double-entry posting workflow."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Document #</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Counterparty</th>
                  <th className="py-2 pr-3 text-right font-medium">Total</th>
                  <th className="py-2 pr-3 font-medium">Extraction</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {docs.map((doc) => (
                  <tr key={doc.id}>
                    <td className="num-tabular py-2 pr-3 font-mono font-medium text-slate-900">
                      {doc.documentNumber}
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{doc.documentType}</td>
                    <td className="py-2 pr-3 text-slate-800">{doc.counterparty}</td>
                    <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
                      {formatMinor(doc.totalMinor)}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge tone={doc.extractionVerified ? 'success' : 'warning'}>
                        {doc.extractionVerified ? 'Verified' : 'Unverified'}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3">
                      <Badge tone={doc.status === 'POSTED' ? 'success' : 'neutral'}>
                        {doc.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-2">
                        {!doc.extractionVerified && doc.status !== 'POSTED' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => verifyMutation.mutate(doc)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verify
                          </Button>
                        )}
                        {doc.extractionVerified && doc.status !== 'POSTED' && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => postMutation.mutate(doc)}
                          >
                            <Send className="h-3.5 w-3.5" />
                            Post Voucher
                          </Button>
                        )}
                      </div>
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
