import { BookOpen, Building2, FileSpreadsheet, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';

interface ReadinessSlot {
  id: string;
  label: string;
  status: string;
  phase: string;
  detail: string;
}

const PIPELINE_STAGES: readonly string[] = [
  'Source Document',
  'Transaction Recognition',
  'Accounting Treatment',
  'Accounting Standard',
  'Journal / Voucher',
  'General Ledger',
  'Trial Balance',
  'Adjustments',
  'Financial Statements',
  'Disclosures',
  'Compliance',
  'Audit Trail',
];

export function DashboardPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity, activePeriod } = useTenantContext();

  const orgConfigured = Boolean(activeOrganisation && activeEntity);

  const readinessSlots: readonly ReadinessSlot[] = [
    {
      id: 'organisation',
      label: 'Organisation & Entity',
      status: orgConfigured
        ? `${activeEntity!.code} (${activeEntity!.accountingFramework})`
        : isAuthenticated
          ? 'Setup Required'
          : 'Not Configured',
      phase: 'Phase 2',
      detail: orgConfigured
        ? `${activeOrganisation!.name} · ${activeEntity!.baseCurrency}${
            activePeriod ? ` · ${activePeriod.label}` : ''
          }`
        : 'No legal entity or fiscal year created yet.',
    },
    {
      id: 'coa',
      label: 'Chart of Accounts',
      status: 'Empty',
      phase: 'Phase 4',
      detail: 'Account hierarchy and opening balances pending.',
    },
    {
      id: 'journals',
      label: 'Journals & Ledger',
      status: 'Empty',
      phase: 'Phases 4–5',
      detail: 'No posted vouchers or general ledger entries.',
    },
    {
      id: 'statements',
      label: 'Financial Statements',
      status: 'Unavailable',
      phase: 'Phase 7',
      detail: 'Requires balanced trial balance and mappings.',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Home Dashboard"
        description="System overview, entity configuration status, and accounting pipeline readiness."
        actions={
          <Badge tone={orgConfigured ? 'success' : 'active'}>
            {orgConfigured ? 'Phase 2 · Entity Active' : 'Phase 2 · Auth & Org Ready'}
          </Badge>
        }
      />

      <section aria-label="Workspace readiness status">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {readinessSlots.map((slot) => (
            <div
              key={slot.id}
              className="rounded-md border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {slot.label}
                </span>
                <Badge tone={slot.id === 'organisation' && orgConfigured ? 'success' : 'planned'}>
                  {slot.phase}
                </Badge>
              </div>
              <p className="mt-2 text-base font-semibold tracking-tight text-slate-900">
                {slot.status}
              </p>
              <p className="mt-1 text-xs text-slate-500">{slot.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {!orgConfigured && (
        <Panel
          title="Accounting Workspace Empty State"
          description="No organisation, chart of accounts, or transaction data has been created yet."
        >
          <EmptyState
            icon={<Building2 className="h-4 w-4" />}
            title="No active organisation or accounting ledger"
            prerequisite="Phase 2 — Authentication, Organisations & Entities"
            description="Sign in and configure your organisation, legal entity, and financial year in Administration. Chart of Accounts and double-entry voucher posting will become active in Phases 3–5."
            action={
              <Link to={isAuthenticated ? '/modules/administration' : '/login'}>
                <Button variant="primary" size="sm">
                  {isAuthenticated ? 'Configure Organisation & Entity' : 'Sign in to Configure'}
                </Button>
              </Link>
            }
          />
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Trial Balance & Financial Position"
          description="Real-time debit/credit totals and statement summaries"
        >
          <EmptyState
            icon={<Scale className="h-4 w-4" />}
            title="No trial balance available"
            prerequisite="Requires Phase 4–5"
            description="Debit and credit totals, running ledger balances, and Schedule III / IFRS statement figures will appear here once posted vouchers exist. Zero placeholder figures are displayed."
          />
        </Panel>

        <Panel
          title="Recent Vouchers & Compliance Tasks"
          description="Source documents, approvals, and statutory filings"
        >
          <EmptyState
            icon={<FileSpreadsheet className="h-4 w-4" />}
            title="No vouchers or filings recorded"
            prerequisite="Requires Phase 4 & Phase 13–14"
            description="Posted vouchers, audit trail events, and tax/compliance deadlines will be listed here once transaction processing and compliance engines are enabled."
          />
        </Panel>
      </div>

      <Panel
        title="Connected Accounting Pipeline"
        description="End-to-end traceability from source document to audit trail"
        headerAction={<Badge tone="neutral">12 Stages</Badge>}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {PIPELINE_STAGES.map((stage, index) => (
            <div
              key={stage}
              className="flex items-center gap-2.5 rounded border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <span className="num-tabular flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                {index + 1}
              </span>
              <span className="truncate text-xs font-medium text-slate-700">
                {stage}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Double-entry core types and exact minor-unit invariants are active in{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700">
              @ledgerx/accounting-core
            </code>
            .
          </span>
        </div>
      </Panel>
    </div>
  );
}
