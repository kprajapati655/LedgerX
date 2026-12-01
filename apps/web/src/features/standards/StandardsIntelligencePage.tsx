import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookMarked, CheckCircle2, Search } from 'lucide-react';
import {
  STARTER_STANDARDS_CATALOG,
  compareFrameworksByTopic,
  searchStandards,
  type AccountingFramework,
  type SourceVerificationStatus,
} from '@ledgerx/standards-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { ApiError } from '../../services/apiClient';
import { standardsService } from '../../services/standardsService';

type StandardsTab = 'catalogue' | 'compare' | 'policies';

export function StandardsIntelligencePage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<StandardsTab>('catalogue');
  const [query, setQuery] = useState('');
  const [frameworkFilter, setFrameworkFilter] = useState<string>('');
  const [verificationFilter, setVerificationFilter] = useState<string>('');
  const [selectedStandardId, setSelectedStandardId] = useState<string>('');
  const [policyTitle, setPolicyTitle] = useState('');
  const [policyText, setPolicyText] = useState('');
  const [policyEffectiveDate, setPolicyEffectiveDate] = useState('2026-04-01');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const standardsQuery = useQuery({
    queryKey: ['standards', query, frameworkFilter, verificationFilter],
    queryFn: () =>
      standardsService.listStandards({
        query: query || undefined,
        framework: (frameworkFilter as AccountingFramework) || undefined,
        verificationStatus:
          (verificationFilter as SourceVerificationStatus) || undefined,
      }),
    enabled: isAuthenticated,
  });

  const compareQuery = useQuery({
    queryKey: ['standards-compare', query],
    queryFn: () => standardsService.compareByTopic(query || undefined),
    enabled: isAuthenticated && tab === 'compare',
  });

  const policiesQuery = useQuery({
    queryKey: ['entity-policies', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      standardsService.listPolicies(activeOrganisation!.id, activeEntity!.id),
    enabled: Boolean(
      isAuthenticated && activeOrganisation && activeEntity && tab === 'policies',
    ),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      standardId,
      status,
    }: {
      standardId: string;
      status: SourceVerificationStatus;
    }) =>
      standardsService.verifyStandard(standardId, {
        sourceVerificationStatus: status,
      }),
    onSuccess: async (updated) => {
      setErrorText(null);
      setFeedback(
        `${updated.identifier} source verification updated to ${updated.sourceVerificationStatus}.`,
      );
      await queryClient.invalidateQueries({ queryKey: ['standards'] });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Verification failed');
    },
  });

  const policyMutation = useMutation({
    mutationFn: () =>
      standardsService.upsertPolicy(activeOrganisation!.id, activeEntity!.id, {
        standardId: selectedStandardId,
        policyTitle,
        policyText,
        effectiveDate: policyEffectiveDate,
      }),
    onSuccess: async () => {
      setPolicyTitle('');
      setPolicyText('');
      setErrorText(null);
      setFeedback('Entity accounting policy saved.');
      await queryClient.invalidateQueries({
        queryKey: ['entity-policies', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to save policy');
    },
  });

  const standards = isAuthenticated
    ? (standardsQuery.data ?? [])
    : searchStandards(STARTER_STANDARDS_CATALOG, {
        query: query || undefined,
        framework: (frameworkFilter as AccountingFramework) || undefined,
        verificationStatus:
          (verificationFilter as SourceVerificationStatus) || undefined,
      });

  const comparisons = isAuthenticated
    ? (compareQuery.data ?? [])
    : compareFrameworksByTopic(STARTER_STANDARDS_CATALOG, query || undefined);

  const policies = policiesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Standards & Formats · Phase 9"
        title="Standards Intelligence"
        description="IFRS, IAS, Ind AS, and US GAAP (FASB ASC) catalogue, paragraph search, source verification, and framework comparison."
        actions={
          <Badge tone={isAuthenticated ? 'active' : 'neutral'}>
            {isAuthenticated ? 'Live Catalogue' : 'Reference Preview'}
          </Badge>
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex gap-1">
          {(
            [
              { id: 'catalogue', label: 'Standards Catalogue' },
              { id: 'compare', label: 'Framework Comparison' },
              { id: 'policies', label: 'Entity Accounting Policies' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'border-[#1e3a5f] text-[#1e3a5f]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, title, or paragraph..."
              className="rounded border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
          {tab === 'catalogue' && (
            <>
              <select
                aria-label="Filter by framework"
                value={frameworkFilter}
                onChange={(e) => setFrameworkFilter(e.target.value)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">All Frameworks</option>
                <option value="IFRS">IFRS / IAS</option>
                <option value="IND_AS">Ind AS</option>
                <option value="US_GAAP">US GAAP</option>
              </select>
              <select
                aria-label="Filter by verification status"
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="">All Verification States</option>
                <option value="IDENTIFIED">Identified (Unverified)</option>
                <option value="PENDING_VERIFICATION">Pending Verification</option>
                <option value="VERIFIED">Verified Official</option>
                <option value="SUPERSEDED">Superseded</option>
              </select>
            </>
          )}
        </div>
      </div>

      {tab === 'catalogue' && (
        <div className="space-y-4">
          {standards.length === 0 ? (
            <Panel>
              <EmptyState
                icon={<BookMarked className="h-4 w-4" />}
                title="No matching standards found"
                description="Adjust your search query, framework filter, or verification status."
              />
            </Panel>
          ) : (
            standards.map((std) => (
              <Panel
                key={std.id}
                title={`${std.identifier} — ${std.officialTitle}`}
                description={`Framework: ${std.framework} · Body: ${std.body} · Effective: ${std.effectiveDate} · Paragraph: ${std.paragraphReference}`}
                headerAction={
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        std.sourceVerificationStatus === 'VERIFIED'
                          ? 'success'
                          : std.sourceVerificationStatus === 'SUPERSEDED'
                            ? 'neutral'
                            : 'warning'
                      }
                    >
                      {std.sourceVerificationStatus}
                    </Badge>
                    {isAuthenticated && std.sourceVerificationStatus !== 'VERIFIED' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          verifyMutation.mutate({
                            standardId: std.id,
                            status: 'VERIFIED',
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Verified
                      </Button>
                    )}
                  </div>
                }
              >
                <div className="space-y-2 text-xs text-slate-700">
                  <p>{std.treatmentExplanation}</p>
                  <p className="text-slate-500">
                    Official Source: {std.officialSource.publisher} —{' '}
                    {std.officialSource.documentTitle}
                  </p>
                  {std.versions[0] && (
                    <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <span className="block font-semibold text-slate-800">
                          Recognition
                        </span>
                        <span className="text-slate-600">
                          {std.versions[0].recognitionGuidance}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-slate-800">
                          Measurement
                        </span>
                        <span className="text-slate-600">
                          {std.versions[0].measurementGuidance}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-slate-800">
                          Presentation
                        </span>
                        <span className="text-slate-600">
                          {std.versions[0].presentationGuidance}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-slate-800">
                          Disclosures
                        </span>
                        <span className="text-slate-600">
                          {std.versions[0].disclosureRequirements}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </Panel>
            ))
          )}
        </div>
      )}

      {tab === 'compare' && (
        <Panel title="Cross-Framework Comparison (IFRS vs. Ind AS vs. US GAAP)">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Topic</th>
                  <th className="py-2 pr-3 font-medium">IFRS / IAS</th>
                  <th className="py-2 pr-3 font-medium">Ind AS</th>
                  <th className="py-2 font-medium">US GAAP (FASB ASC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {comparisons.map((row) => (
                  <tr key={row.topic}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      {row.topic}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      {row.ifrs.map((s) => s.identifier).join(', ') || '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      {row.indAs.map((s) => s.identifier).join(', ') || '—'}
                    </td>
                    <td className="py-2.5 text-slate-700">
                      {row.usGaap.map((s) => s.identifier).join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'policies' && (
        <div className="space-y-6">
          {!isAuthenticated || !activeOrganisation || !activeEntity ? (
            <Panel>
              <EmptyState
                title="Select an organisation and legal entity first"
                prerequisite="Requires Phase 2 Setup"
                description="Sign in and select an active entity to bind entity-level accounting policies to official standards."
              />
            </Panel>
          ) : (
            <>
              <Panel title={`Assign Accounting Policy — ${activeEntity.code}`}>
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    policyMutation.mutate();
                  }}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Standard
                      </label>
                      <select
                        value={selectedStandardId}
                        onChange={(e) => setSelectedStandardId(e.target.value)}
                        required
                        className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Select standard...</option>
                        {standards.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.identifier} — {s.officialTitle}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Policy Title
                      </label>
                      <input
                        value={policyTitle}
                        onChange={(e) => setPolicyTitle(e.target.value)}
                        placeholder="Revenue Recognition Policy"
                        required
                        className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Effective Date
                      </label>
                      <input
                        type="date"
                        value={policyEffectiveDate}
                        onChange={(e) => setPolicyEffectiveDate(e.target.value)}
                        required
                        className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Policy Statement
                    </label>
                    <textarea
                      rows={3}
                      value={policyText}
                      onChange={(e) => setPolicyText(e.target.value)}
                      required
                      className="mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={policyMutation.isPending}
                  >
                    Save Accounting Policy
                  </Button>
                </form>
              </Panel>

              <Panel title="Configured Entity Policies">
                {policies.length === 0 ? (
                  <EmptyState
                    title="No entity accounting policies configured"
                    description="Link an accounting standard above to document this entity's adopted policies."
                  />
                ) : (
                  <div className="space-y-3">
                    {policies.map((p) => (
                      <div
                        key={p.id}
                        className="rounded border border-slate-200 bg-slate-50/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">
                            {p.standardIdentifier} — {p.policyTitle}
                          </span>
                          <span className="num-tabular text-slate-500">
                            Effective {p.effectiveDate}
                          </span>
                        </div>
                        <p className="mt-1.5 text-slate-700">{p.policyText}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            </>
          )}
        </div>
      )}
    </div>
  );
}
