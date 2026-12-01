import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

type TaxTab = 'rules' | 'transactions' | 'reconciliation' | 'income-tax';

export function TaxationPage() {
  const { activeOrganisation, activeEntity } = useTenantContext();
  const activeOrganisationId = activeOrganisation?.id ?? null;
  const activeEntityId = activeEntity?.id ?? null;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TaxTab>('rules');
  const [jurisdictionFilter, setJurisdictionFilter] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Versioned rule form
  const [newJurisdiction, setNewJurisdiction] = useState('IN');
  const [newCategory, setNewCategory] = useState<
    | 'GST'
    | 'TDS'
    | 'TCS'
    | 'INCOME_TAX'
    | 'DEFERRED_TAX'
    | 'VAT'
    | 'SALES_TAX'
    | 'CORPORATE_TAX'
    | 'WITHHOLDING_TAX'
  >('GST');
  const [newRuleCode, setNewRuleCode] = useState('IN_GST_18');
  const [newRuleTitle, setNewRuleTitle] = useState('India GST 18% FY2026-27');
  const [newRatePct, setNewRatePct] = useState('18');
  const [newEffectiveFrom, setNewEffectiveFrom] = useState('2026-04-01');

  // Tax transaction form
  const [txRuleCode, setTxRuleCode] = useState('IN_GST_18');
  const [txJurisdiction, setTxJurisdiction] = useState('IN');
  const [txDate, setTxDate] = useState('2026-12-01');
  const [counterpartyName, setCounterpartyName] = useState('Apex Traders');
  const [counterpartyTaxId, setCounterpartyTaxId] = useState('27AAAAA0000A1Z5');
  const [taxableMajor, setTaxableMajor] = useState('10000');
  const [supplierState, setSupplierState] = useState('MH');
  const [recipientState, setRecipientState] = useState('MH');
  const [itcEligible, setItcEligible] = useState(true);

  // GST Reconciliation form
  const [reconInvoice, setReconInvoice] = useState('INV-2026-01');
  const [reconGstin, setReconGstin] = useState('27AAAAA0000A1Z5');
  const [booksTaxMajor, setBooksTaxMajor] = useState('1800');
  const [portalTaxMajor, setPortalTaxMajor] = useState('1800');

  // Income Tax & Deferred Tax form
  const [fyLabel, setFyLabel] = useState('FY 2026-27');
  const [profitMajor, setProfitMajor] = useState('500000');
  const [permDiffMajor, setPermDiffMajor] = useState('20000');
  const [tempDiffMajor, setTempDiffMajor] = useState('50000');
  const [taxRatePct, setTaxRatePct] = useState('25.17');

  const rulesQuery = useQuery({
    queryKey: [
      'tax-rules',
      activeOrganisationId,
      activeEntityId,
      jurisdictionFilter,
    ],
    queryFn: () =>
      accountingService.listTaxRules(
        activeOrganisationId!,
        activeEntityId!,
        jurisdictionFilter || undefined,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const transactionsQuery = useQuery({
    queryKey: ['tax-transactions', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listTaxTransactions(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const reconQuery = useQuery({
    queryKey: ['gst-reconciliation', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listGstReconciliation(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const incomeTaxQuery = useQuery({
    queryKey: ['income-tax', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listIncomeTaxComputations(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['tax-rules'] });
    queryClient.invalidateQueries({ queryKey: ['tax-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['gst-reconciliation'] });
    queryClient.invalidateQueries({ queryKey: ['income-tax'] });
  };

  const createRuleMutation = useMutation({
    mutationFn: () =>
      accountingService.createTaxRule(activeOrganisationId!, activeEntityId!, {
        jurisdiction: newJurisdiction,
        taxCategory: newCategory,
        ruleCode: newRuleCode,
        title: newRuleTitle,
        rateBps: Math.round(Number(newRatePct || 0) * 100),
        thresholdMinor: 0,
        effectiveFrom: newEffectiveFrom,
      }),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createTxMutation = useMutation({
    mutationFn: () =>
      accountingService.createTaxTransaction(
        activeOrganisationId!,
        activeEntityId!,
        {
          ruleCode: txRuleCode,
          jurisdiction: txJurisdiction,
          transactionDate: txDate,
          counterpartyName,
          counterpartyTaxId,
          taxableAmountMinor: Math.round(Number(taxableMajor || 0) * 100),
          supplierStateCode: supplierState,
          recipientStateCode: recipientState,
          itcEligible,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createReconMutation = useMutation({
    mutationFn: () =>
      accountingService.createGstReconciliation(
        activeOrganisationId!,
        activeEntityId!,
        {
          invoiceNumber: reconInvoice,
          supplierGstin: reconGstin,
          booksTaxMinor: Math.round(Number(booksTaxMajor || 0) * 100),
          portalTaxMinor: Math.round(Number(portalTaxMajor || 0) * 100),
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createIncomeTaxMutation = useMutation({
    mutationFn: () =>
      accountingService.createIncomeTaxComputation(
        activeOrganisationId!,
        activeEntityId!,
        {
          financialYearLabel: fyLabel,
          accountingProfitMinor: Math.round(Number(profitMajor || 0) * 100),
          permanentDiffMinor: Math.round(Number(permDiffMajor || 0) * 100),
          temporaryDiffMinor: Math.round(Number(tempDiffMajor || 0) * 100),
          taxRateBps: Math.round(Number(taxRatePct || 0) * 100),
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  if (!activeOrganisationId || !activeEntityId || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Compliance & Taxation"
          description="Version-controlled GST (CGST/SGST/IGST/ITC), GST Reconciliation, TDS/TCS, Current & Deferred Income Tax, and international VAT/Sales Tax rules."
        />
        <EmptyState
          title="Select an organisation and legal entity first"
          description="Use the Administration workspace to select an active organisation and legal entity before managing tax rules or computations."
        />
      </div>
    );
  }

  const currency = activeEntity.baseCurrency;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance & Taxation"
        description={`Version-controlled tax rules, GST/ITC, TDS/TCS, and Current/Deferred Tax for ${activeEntity.name} (${currency})`}
      />

      {errorMessage ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['rules', 'Versioned Tax Rules'],
            ['transactions', 'GST (CGST/SGST/IGST/ITC) & TDS/TCS'],
            ['reconciliation', 'GST ITC Reconciliation'],
            ['income-tax', 'Income Tax (Current & Deferred)'],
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

      {activeTab === 'rules' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel title="Publish New Rule Version">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700">
                    Jurisdiction
                  </label>
                  <input
                    value={newJurisdiction}
                    onChange={(e) => setNewJurisdiction(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as typeof newCategory)
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                  >
                    <option value="GST">GST</option>
                    <option value="TDS">TDS</option>
                    <option value="TCS">TCS</option>
                    <option value="INCOME_TAX">INCOME_TAX</option>
                    <option value="DEFERRED_TAX">DEFERRED_TAX</option>
                    <option value="VAT">VAT (Intl)</option>
                    <option value="SALES_TAX">SALES_TAX (Intl)</option>
                    <option value="CORPORATE_TAX">CORPORATE_TAX (Intl)</option>
                    <option value="WITHHOLDING_TAX">WITHHOLDING_TAX (Intl)</option>
                  </select>
                </div>
              </div>
              <input
                value={newRuleCode}
                onChange={(e) => setNewRuleCode(e.target.value)}
                placeholder="Rule Code"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <input
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
                placeholder="Title"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={newRatePct}
                  onChange={(e) => setNewRatePct(e.target.value)}
                  placeholder="Rate %"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  type="date"
                  value={newEffectiveFrom}
                  onChange={(e) => setNewEffectiveFrom(e.target.value)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <Button
                onClick={() => createRuleMutation.mutate()}
                disabled={createRuleMutation.isPending}
              >
                Publish Rule Version
              </Button>
            </div>
          </Panel>

          <div className="lg:col-span-2">
            <Panel title="Version-Controlled Tax Rule Registry">
              <div className="mb-3 flex items-center gap-2 text-xs">
                <span>Filter Jurisdiction:</span>
                <select
                  value={jurisdictionFilter}
                  onChange={(e) => setJurisdictionFilter(e.target.value)}
                  className="rounded-md border border-slate-300 px-2 py-1"
                >
                  <option value="">All</option>
                  <option value="IN">IN (India)</option>
                  <option value="UK">UK (VAT)</option>
                  <option value="US">US (Sales Tax)</option>
                </select>
              </div>
              <div className="space-y-2 text-xs">
                {(rulesQuery.data ?? []).map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2.5"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        [{rule.jurisdiction}] {rule.ruleCode} (v{rule.versionNumber})
                        — {rule.title}
                      </div>
                      <div className="text-slate-500">
                        {rule.taxCategory} | Rate: {(rule.rateBps / 100).toFixed(2)}% |
                        Effective from {rule.effectiveFrom}
                      </div>
                    </div>
                    <Badge tone={rule.isActive ? 'success' : 'neutral'}>
                      {rule.isActive ? 'ACTIVE' : 'ARCHIVED'}
                    </Badge>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      ) : null}

      {activeTab === 'transactions' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel title="Record GST / TDS / TCS Transaction">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={txJurisdiction}
                  onChange={(e) => setTxJurisdiction(e.target.value)}
                  placeholder="Jurisdiction"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={txRuleCode}
                  onChange={(e) => setTxRuleCode(e.target.value)}
                  placeholder="Rule Code"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <input
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                placeholder="Counterparty"
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={counterpartyTaxId}
                  onChange={(e) => setCounterpartyTaxId(e.target.value)}
                  placeholder="GSTIN / PAN"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={taxableMajor}
                  onChange={(e) => setTaxableMajor(e.target.value)}
                  placeholder={`Amount (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={supplierState}
                  onChange={(e) => setSupplierState(e.target.value)}
                  placeholder="From State"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={recipientState}
                  onChange={(e) => setRecipientState(e.target.value)}
                  placeholder="To State"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={itcEligible}
                  onChange={(e) => setItcEligible(e.target.checked)}
                />
                ITC Eligible (for GST)
              </label>
              <Button
                onClick={() => createTxMutation.mutate()}
                disabled={createTxMutation.isPending}
              >
                Compute & Record Tax
              </Button>
            </div>
          </Panel>

          <div className="lg:col-span-2">
            <Panel title="Recorded Tax Register">
              <div className="space-y-2 text-xs">
                {(transactionsQuery.data ?? []).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-2.5"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        [{tx.taxCategory}] {tx.counterpartyName} ({tx.ruleCode})
                      </div>
                      <div className="text-slate-500 tabular-nums">
                        Base: {currency} {formatMinor(tx.taxableAmountMinor)} | CGST:{' '}
                        {formatMinor(tx.cgstMinor)} | SGST:{' '}
                        {formatMinor(tx.sgstMinor)} | IGST:{' '}
                        {formatMinor(tx.igstMinor)} | WHT:{' '}
                        {formatMinor(tx.withholdingMinor)}
                      </div>
                    </div>
                    <Badge tone={tx.itcEligible ? 'success' : 'neutral'}>
                      Total {currency} {formatMinor(tx.totalTaxMinor)}
                    </Badge>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      ) : null}

      {activeTab === 'reconciliation' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="GST Books vs GSTR-2B Reconciliation">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={reconInvoice}
                  onChange={(e) => setReconInvoice(e.target.value)}
                  placeholder="Invoice Number"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={reconGstin}
                  onChange={(e) => setReconGstin(e.target.value)}
                  placeholder="Supplier GSTIN"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={booksTaxMajor}
                  onChange={(e) => setBooksTaxMajor(e.target.value)}
                  placeholder={`Books Tax (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={portalTaxMajor}
                  onChange={(e) => setPortalTaxMajor(e.target.value)}
                  placeholder={`Portal GSTR-2B (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button
                onClick={() => createReconMutation.mutate()}
                disabled={createReconMutation.isPending}
              >
                Match Books vs Portal
              </Button>
            </div>
          </Panel>

          <Panel title="ITC Reconciliation Results">
            <div className="space-y-2 text-xs">
              {(reconQuery.data ?? []).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {entry.invoiceNumber} — {entry.supplierGstin}
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      Books: {currency} {formatMinor(entry.booksTaxMinor)} | Portal:{' '}
                      {currency} {formatMinor(entry.portalTaxMinor)} | Variance:{' '}
                      {currency} {formatMinor(entry.varianceMinor)}
                    </div>
                  </div>
                  <Badge
                    tone={
                      entry.matchStatus === 'MATCHED' ? 'success' : 'warning'
                    }
                  >
                    {entry.matchStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'income-tax' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Current Tax & Deferred Tax Computation">
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={fyLabel}
                  onChange={(e) => setFyLabel(e.target.value)}
                  placeholder="Financial Year"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={taxRatePct}
                  onChange={(e) => setTaxRatePct(e.target.value)}
                  placeholder="Tax Rate %"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={profitMajor}
                  onChange={(e) => setProfitMajor(e.target.value)}
                  placeholder={`Profit (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={permDiffMajor}
                  onChange={(e) => setPermDiffMajor(e.target.value)}
                  placeholder="Perm Diff"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={tempDiffMajor}
                  onChange={(e) => setTempDiffMajor(e.target.value)}
                  placeholder="Temp Diff"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <Button
                onClick={() => createIncomeTaxMutation.mutate()}
                disabled={createIncomeTaxMutation.isPending}
              >
                Compute Current & Deferred Tax
              </Button>
            </div>
          </Panel>

          <Panel title="Income Tax Provisions">
            <div className="space-y-2 text-xs">
              {(incomeTaxQuery.data ?? []).map((comp) => (
                <div
                  key={comp.id}
                  className="rounded border border-slate-200 p-2.5"
                >
                  <div className="flex justify-between font-medium text-slate-900">
                    <span>{comp.financialYearLabel}</span>
                    <span>
                      Effective Rate: {(comp.effectiveTaxRateBps / 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="text-slate-600 tabular-nums">
                    Taxable: {currency} {formatMinor(comp.taxableIncomeMinor)} |
                    Current Tax: {currency} {formatMinor(comp.currentTaxMinor)} |
                    DTA: {currency} {formatMinor(comp.deferredTaxAssetMinor)} |
                    DTL: {currency} {formatMinor(comp.deferredTaxLiabilityMinor)}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
