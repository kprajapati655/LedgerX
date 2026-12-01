import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Building2, Calendar, Lock, Unlock } from 'lucide-react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import type { AccountingFrameworkCode } from '@ledgerx/shared';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { organisationService } from '../../services/organisationService';

export function AdministrationPage() {
  const { isAuthenticated, refreshProfile } = useAuth();
  const {
    organisations,
    activeOrganisation,
    entities,
    activeEntity,
    financialYears,
    selectOrganisationId,
    selectEntityId,
  } = useTenantContext();
  const queryClient = useQueryClient();

  const [orgName, setOrgName] = useState('');
  const [orgSlug, setOrgSlug] = useState('');
  const [entityCode, setEntityCode] = useState('');
  const [entityName, setEntityName] = useState('');
  const [entityLegalName, setEntityLegalName] = useState('');
  const [framework, setFramework] = useState<AccountingFrameworkCode>('IND_AS');
  const [jurisdiction, setJurisdiction] = useState('IN');
  const [baseCurrency, setBaseCurrency] = useState('INR');
  const [fyLabel, setFyLabel] = useState('FY 2026-27');
  const [fyStart, setFyStart] = useState('2026-04-01');
  const [fyEnd, setFyEnd] = useState('2027-03-31');
  const [approvalType, setApprovalType] = useState<
    'VOUCHER_POST' | 'PERIOD_CLOSE' | 'REPORT_RELEASE' | 'TAX_FILING'
  >('PERIOD_CLOSE');
  const [approvalRef, setApprovalRef] = useState('FY26-P12');
  const [approvalSummary, setApprovalSummary] = useState(
    'Approve period lock and financial statement release',
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const securityQuery = useQuery({
    queryKey: ['security-posture'],
    queryFn: () => accountingService.getSecurityPosture(),
    enabled: isAuthenticated,
  });

  const approvalsQuery = useQuery({
    queryKey: ['entity-approvals', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listApprovals(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const createApprovalMutation = useMutation({
    mutationFn: () =>
      accountingService.createApproval(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          approvalType,
          referenceCode: approvalRef,
          summary: approvalSummary,
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity-approvals'] });
    },
  });

  const decideApprovalMutation = useMutation({
    mutationFn: (params: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      accountingService.decideApproval(
        activeOrganisation!.id,
        activeEntity!.id,
        params.id,
        { status: params.status, decisionRemarks: `Marked ${params.status}` },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity-approvals'] });
    },
  });

  const createOrgMutation = useMutation({
    mutationFn: () =>
      organisationService.createOrganisation({ name: orgName, slug: orgSlug }),
    onSuccess: async (org) => {
      setOrgName('');
      setOrgSlug('');
      setErrorText(null);
      setFeedback(`Organisation "${org.name}" created.`);
      await refreshProfile();
      await queryClient.invalidateQueries({ queryKey: ['organisations'] });
      selectOrganisationId(org.id);
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof ApiError ? err.message : 'Failed to create organisation');
    },
  });

  const createEntityMutation = useMutation({
    mutationFn: () =>
      organisationService.createEntity(activeOrganisation!.id, {
        code: entityCode,
        name: entityName,
        legalName: entityLegalName,
        accountingFramework: framework,
        legalJurisdiction: jurisdiction,
        baseCurrency,
      }),
    onSuccess: async (entity) => {
      setEntityCode('');
      setEntityName('');
      setEntityLegalName('');
      setErrorText(null);
      setFeedback(`Entity "${entity.name}" created.`);
      await queryClient.invalidateQueries({
        queryKey: ['entities', activeOrganisation?.id],
      });
      selectEntityId(entity.id);
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof ApiError ? err.message : 'Failed to create entity');
    },
  });

  const createFyMutation = useMutation({
    mutationFn: () =>
      organisationService.createFinancialYear(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          label: fyLabel,
          startDate: fyStart,
          endDate: fyEnd,
        },
      ),
    onSuccess: async (fy) => {
      setErrorText(null);
      setFeedback(`Financial year "${fy.label}" created with ${fy.periods.length} periods.`);
      await queryClient.invalidateQueries({
        queryKey: ['financial-years', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof ApiError ? err.message : 'Failed to create financial year');
    },
  });

  const togglePeriodMutation = useMutation({
    mutationFn: ({ periodId, lock }: { periodId: string; lock: boolean }) =>
      organisationService.togglePeriodLock(activeOrganisation!.id, periodId, lock),
    onSuccess: async () => {
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['financial-years', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to update period status');
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="System · Phase 2"
          title="Administration"
          description="Organisations, legal entities, branches, and fiscal period locks."
        />
        <Panel title="Authentication Required">
          <EmptyState
            icon={<Building2 className="h-4 w-4" />}
            title="Sign in to configure organisations and entities"
            prerequisite="Phase 2 Authentication"
            description="Organisation and entity records are isolated per tenant and protected by role-based permissions."
            action={
              <div className="flex gap-2">
                <Link to="/login">
                  <Button variant="primary" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="sm">
                    Create account
                  </Button>
                </Link>
              </div>
            }
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System · Phase 2"
        title="Administration & Entity Setup"
        description="Configure tenant organisations, legal entities (framework, jurisdiction, base currency), and fiscal periods."
        actions={<Badge tone="active">Phase 2 Active</Badge>}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Organisations"
          description="Create or switch your active tenant organisation"
          headerAction={<Badge tone="neutral">{organisations.length} total</Badge>}
        >
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              createOrgMutation.mutate();
            }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Organisation Name
                </label>
                <input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Acme Holdings Ltd"
                  required
                  className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  URL Slug
                </label>
                <input
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                  placeholder="acme-holdings"
                  required
                  className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={createOrgMutation.isPending}
            >
              {createOrgMutation.isPending ? 'Creating...' : 'Create Organisation'}
            </Button>
          </form>

          {organisations.length > 0 && (
            <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200 pt-2">
              {organisations.map((org) => (
                <li
                  key={org.id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <div>
                    <span className="font-medium text-slate-900">{org.name}</span>
                    <span className="ml-2 text-xs text-slate-500">/{org.slug}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{org.roleCode}</Badge>
                    <Button
                      size="sm"
                      variant={
                        activeOrganisation?.id === org.id ? 'primary' : 'secondary'
                      }
                      onClick={() => selectOrganisationId(org.id)}
                    >
                      {activeOrganisation?.id === org.id ? 'Active' : 'Select'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Legal Entities"
          description="Keep accounting framework, legal jurisdiction, and base currency separate"
          headerAction={<Badge tone="neutral">{entities.length} in org</Badge>}
        >
          {!activeOrganisation ? (
            <EmptyState
              title="Select or create an organisation first"
              description="Legal entities are scoped strictly inside an organisation."
            />
          ) : (
            <>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  createEntityMutation.mutate();
                }}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Code
                    </label>
                    <input
                      value={entityCode}
                      onChange={(e) => setEntityCode(e.target.value)}
                      placeholder="ACME-IN"
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Display Name
                    </label>
                    <input
                      value={entityName}
                      onChange={(e) => setEntityName(e.target.value)}
                      placeholder="Acme India"
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Registered Legal Name
                  </label>
                  <input
                    value={entityLegalName}
                    onChange={(e) => setEntityLegalName(e.target.value)}
                    placeholder="Acme India Private Limited"
                    required
                    className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Framework
                    </label>
                    <select
                      value={framework}
                      onChange={(e) =>
                        setFramework(e.target.value as AccountingFrameworkCode)
                      }
                      className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="IND_AS">Ind AS</option>
                      <option value="IFRS">IFRS</option>
                      <option value="US_GAAP">US GAAP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Jurisdiction
                    </label>
                    <input
                      value={jurisdiction}
                      onChange={(e) => setJurisdiction(e.target.value)}
                      placeholder="IN"
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Base Currency
                    </label>
                    <input
                      value={baseCurrency}
                      onChange={(e) => setBaseCurrency(e.target.value)}
                      placeholder="INR"
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={createEntityMutation.isPending}
                >
                  {createEntityMutation.isPending ? 'Creating...' : 'Create Entity'}
                </Button>
              </form>

              {entities.length > 0 && (
                <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200 pt-2">
                  {entities.map((entity) => (
                    <li
                      key={entity.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                    >
                      <div>
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {entity.code}
                        </span>
                        <span className="ml-2 font-medium text-slate-900">
                          {entity.name}
                        </span>
                        <span className="ml-2 text-xs text-slate-500">
                          {entity.accountingFramework} · {entity.legalJurisdiction} ·{' '}
                          {entity.baseCurrency}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant={
                          activeEntity?.id === entity.id ? 'primary' : 'secondary'
                        }
                        onClick={() => selectEntityId(entity.id)}
                      >
                        {activeEntity?.id === entity.id ? 'Active' : 'Select'}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Panel>
      </div>

      <Panel
        title="Financial Years & Accounting Period Locks"
        description="Generate 12 monthly periods and enforce period locks"
        headerAction={
          activeEntity ? (
            <Badge tone="active">{activeEntity.code}</Badge>
          ) : undefined
        }
      >
        {!activeEntity ? (
          <EmptyState
            icon={<Calendar className="h-4 w-4" />}
            title="No active legal entity selected"
            description="Create or select a legal entity above to configure financial years and accounting periods."
          />
        ) : (
          <div className="space-y-6">
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                createFyMutation.mutate();
              }}
            >
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Financial Year Label
                </label>
                <input
                  value={fyLabel}
                  onChange={(e) => setFyLabel(e.target.value)}
                  required
                  className="mt-1 block rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Start Date
                </label>
                <input
                  type="date"
                  value={fyStart}
                  onChange={(e) => setFyStart(e.target.value)}
                  required
                  className="mt-1 block rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  End Date
                </label>
                <input
                  type="date"
                  value={fyEnd}
                  onChange={(e) => setFyEnd(e.target.value)}
                  required
                  className="mt-1 block rounded border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={createFyMutation.isPending}
              >
                {createFyMutation.isPending
                  ? 'Generating...'
                  : 'Create Financial Year'}
              </Button>
            </form>

            {financialYears.length === 0 ? (
              <EmptyState
                title="No financial years configured"
                description="Create a financial year above to generate monthly accounting periods."
              />
            ) : (
              financialYears.map((fy) => (
                <div
                  key={fy.id}
                  className="rounded border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {fy.label}{' '}
                      <span className="num-tabular font-normal text-xs text-slate-500">
                        ({fy.startDate} to {fy.endDate})
                      </span>
                    </h3>
                    <Badge tone={fy.status === 'OPEN' ? 'success' : 'neutral'}>
                      {fy.status}
                    </Badge>
                  </div>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3 font-medium">#</th>
                          <th className="py-2 pr-3 font-medium">Period</th>
                          <th className="py-2 pr-3 font-medium">Start</th>
                          <th className="py-2 pr-3 font-medium">End</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {fy.periods.map((period) => {
                          const isLocked = period.status === 'LOCKED';
                          return (
                            <tr key={period.id}>
                              <td className="num-tabular py-2 pr-3 text-slate-600">
                                {period.periodNumber}
                              </td>
                              <td className="py-2 pr-3 font-medium text-slate-900">
                                {period.label}
                              </td>
                              <td className="num-tabular py-2 pr-3 text-slate-600">
                                {period.startDate}
                              </td>
                              <td className="num-tabular py-2 pr-3 text-slate-600">
                                {period.endDate}
                              </td>
                              <td className="py-2 pr-3">
                                <Badge
                                  tone={
                                    period.status === 'OPEN'
                                      ? 'success'
                                      : 'warning'
                                  }
                                >
                                  {period.status}
                                </Badge>
                              </td>
                              <td className="py-2 text-right">
                                {period.status !== 'CLOSED' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      togglePeriodMutation.mutate({
                                        periodId: period.id,
                                        lock: !isLocked,
                                      })
                                    }
                                  >
                                    {isLocked ? (
                                      <>
                                        <Unlock className="h-3.5 w-3.5" />
                                        Unlock
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="h-3.5 w-3.5" />
                                        Lock
                                      </>
                                    )}
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Governance Approvals"
          description="Maker-checker approvals for voucher posting, period close, report release, and tax filings"
        >
          {!activeOrganisation || !activeEntity ? (
            <EmptyState
              title="Select an entity first"
              description="Choose an active legal entity to manage governance approvals."
            />
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={approvalType}
                  onChange={(e) =>
                    setApprovalType(e.target.value as typeof approvalType)
                  }
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="PERIOD_CLOSE">Period Close</option>
                  <option value="REPORT_RELEASE">Report Release</option>
                  <option value="VOUCHER_POST">Voucher Post</option>
                  <option value="TAX_FILING">Tax Filing</option>
                </select>
                <input
                  value={approvalRef}
                  onChange={(e) => setApprovalRef(e.target.value)}
                  placeholder="Reference"
                  className="rounded border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={approvalSummary}
                  onChange={(e) => setApprovalSummary(e.target.value)}
                  className="flex-1 rounded border border-slate-300 px-2.5 py-1.5"
                />
                <Button
                  size="sm"
                  onClick={() => createApprovalMutation.mutate()}
                  disabled={createApprovalMutation.isPending}
                >
                  Request
                </Button>
              </div>
              <div className="space-y-2 pt-2">
                {(approvalsQuery.data ?? []).map((apr) => (
                  <div
                    key={apr.id}
                    className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        [{apr.approvalType}] {apr.referenceCode}
                      </div>
                      <div className="text-slate-500">{apr.summary}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          apr.status === 'APPROVED'
                            ? 'success'
                            : apr.status === 'REJECTED'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {apr.status}
                      </Badge>
                      {apr.status === 'PENDING' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            decideApprovalMutation.mutate({
                              id: apr.id,
                              status: 'APPROVED',
                            })
                          }
                        >
                          Approve
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Production Security Posture"
          description="Live verification of database readiness, encryption, HTTP hardening, rate limiting, and audit chain"
        >
          {securityQuery.data ? (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded border border-slate-200 p-2.5">
                <div className="text-slate-500">Database Connectivity</div>
                <div className="font-semibold text-slate-900">
                  {securityQuery.data.databaseConnected ? 'READY' : 'DEGRADED'}
                </div>
              </div>
              <div className="rounded border border-slate-200 p-2.5">
                <div className="text-slate-500">AES-256-GCM Key</div>
                <div className="font-semibold text-slate-900">
                  {securityQuery.data.encryptionConfigured
                    ? 'CONFIGURED'
                    : 'DEV DEFAULT'}
                </div>
              </div>
              <div className="rounded border border-slate-200 p-2.5">
                <div className="text-slate-500">Security Headers & Rate Limit</div>
                <div className="font-semibold text-slate-900">
                  {securityQuery.data.securityHeadersEnabled &&
                  securityQuery.data.rateLimitingEnabled
                    ? 'ACTIVE'
                    : 'INACTIVE'}
                </div>
              </div>
              <div className="rounded border border-slate-200 p-2.5">
                <div className="text-slate-500">Tamper-Evident Audit Chain</div>
                <div className="font-semibold text-slate-900">
                  {securityQuery.data.tamperEvidentAuditChain
                    ? 'ENABLED'
                    : 'DISABLED'}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Checking live security posture...
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
