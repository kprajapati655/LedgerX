import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { formatMinor } from '../../utils/money';

type AuditTab = 'planning' | 'programme' | 'papers' | 'reports';

export function AuditAssurancePage() {
  const { activeOrganisation, activeEntity } = useTenantContext();
  const activeOrganisationId = activeOrganisation?.id ?? null;
  const activeEntityId = activeEntity?.id ?? null;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<AuditTab>('planning');
  const [selectedEngagementId, setSelectedEngagementId] = useState<string>('');

  // Engagement form
  const [title, setTitle] = useState('FY2026 Statutory Audit');
  const [scopeSummary, setScopeSummary] = useState(
    'Statutory audit of financial statements and internal financial controls.',
  );
  const [benchmark, setBenchmark] = useState<
    'REVENUE' | 'TOTAL_ASSETS' | 'PROFIT_BEFORE_TAX' | 'EQUITY'
  >('REVENUE');
  const [benchmarkAmount, setBenchmarkAmount] = useState('100000');

  // Risk form
  const [riskArea, setRiskArea] = useState('Revenue Recognition');
  const [riskAssertion, setRiskAssertion] = useState('Occurrence & Cutoff');
  const [inherentRisk, setInherentRisk] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('HIGH');
  const [controlRisk, setControlRisk] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');

  // Programme form
  const [procedureType, setProcedureType] = useState<
    'CONTROL_TEST' | 'SUBSTANTIVE' | 'VOUCHING' | 'VERIFICATION'
  >('VOUCHING');
  const [progArea, setProgArea] = useState('Sales & Receivables');
  const [procedureText, setProcedureText] = useState(
    'Vouch sample sales invoices against dispatch notes and bank receipts.',
  );
  const [populationCount, setPopulationCount] = useState('120');
  const [populationValue, setPopulationValue] = useState('50000');

  // Working paper & observation forms
  const [wpRefCode, setWpRefCode] = useState('WP-REV-01');
  const [wpTitle, setWpTitle] = useState('Sales Vouching Schedule');
  const [wpSummary, setWpSummary] = useState(
    'Inspected 18 sales invoices and matched GST/dispatch records.',
  );
  const [obsArea, setObsArea] = useState('Cutoff Testing');
  const [obsText, setObsText] = useState(
    'Two year-end invoices recorded prior to dispatch.',
  );
  const [obsAmount, setObsAmount] = useState('500');
  const [mgmtResponse, setMgmtResponse] = useState('');

  // Report form
  const [basisForOpinion, setBasisForOpinion] = useState(
    'Conducted in accordance with Standards on Auditing. Sufficient appropriate evidence obtained.',
  );
  const [keyAuditMatters, setKeyAuditMatters] = useState(
    'Revenue recognition cutoff and trade receivables recoverability.',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const engagementsQuery = useQuery({
    queryKey: ['audit-engagements', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.listAuditEngagements(
        activeOrganisationId!,
        activeEntityId!,
      ),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  useEffect(() => {
    const first = engagementsQuery.data?.[0];
    if (!selectedEngagementId && first) {
      setSelectedEngagementId(first.id);
    }
  }, [engagementsQuery.data, selectedEngagementId]);

  const workspaceQuery = useQuery({
    queryKey: [
      'audit-workspace',
      activeOrganisationId,
      activeEntityId,
      selectedEngagementId,
    ],
    queryFn: () =>
      accountingService.getAuditWorkspace(
        activeOrganisationId!,
        activeEntityId!,
        selectedEngagementId,
      ),
    enabled: Boolean(
      activeOrganisationId && activeEntityId && selectedEngagementId,
    ),
  });

  const logsVerifyQuery = useQuery({
    queryKey: ['audit-logs-verify', activeOrganisationId, activeEntityId],
    queryFn: () =>
      accountingService.verifyAuditLogs(activeOrganisationId!, activeEntityId!),
    enabled: Boolean(activeOrganisationId && activeEntityId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['audit-engagements'] });
    queryClient.invalidateQueries({ queryKey: ['audit-workspace'] });
    queryClient.invalidateQueries({ queryKey: ['audit-logs-verify'] });
  };

  const createEngagementMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditEngagement(
        activeOrganisationId!,
        activeEntityId!,
        {
          title,
          scopeSummary,
          materialityBenchmark: benchmark,
          benchmarkAmountMinor: Math.round(Number(benchmarkAmount || 0) * 100),
        },
      ),
    onSuccess: (created) => {
      setErrorMessage(null);
      setSelectedEngagementId(created.id);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createRiskMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditRisk(activeOrganisationId!, activeEntityId!, {
        engagementId: selectedEngagementId,
        area: riskArea,
        assertion: riskAssertion,
        controlDesignEffective: controlRisk !== 'HIGH',
        internalControlNotes: 'Evaluated walkthrough and control design.',
        inherentRisk,
        controlRisk,
      }),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createProgrammeMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditProgrammeItem(
        activeOrganisationId!,
        activeEntityId!,
        {
          engagementId: selectedEngagementId,
          procedureType,
          area: progArea,
          procedureText,
          samplingMethod: 'MONETARY_UNIT',
          populationCount: Number(populationCount || 0),
          populationValueMinor: Math.round(Number(populationValue || 0) * 100),
          riskLevel: inherentRisk,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const completeProgrammeMutation = useMutation({
    mutationFn: (itemId: string) =>
      accountingService.updateAuditProgrammeItem(
        activeOrganisationId!,
        activeEntityId!,
        itemId,
        {
          status: 'COMPLETED',
          conclusion: 'Procedure completed without material exception.',
        },
      ),
    onSuccess: () => invalidateAll(),
  });

  const createWorkingPaperMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditWorkingPaper(
        activeOrganisationId!,
        activeEntityId!,
        {
          engagementId: selectedEngagementId,
          refCode: wpRefCode,
          title: wpTitle,
          evidenceSummary: wpSummary,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const createObservationMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditObservation(
        activeOrganisationId!,
        activeEntityId!,
        {
          engagementId: selectedEngagementId,
          area: obsArea,
          severity: 'MEDIUM',
          exceptionAmountMinor: Math.round(Number(obsAmount || 0) * 100),
          observationText: obsText,
        },
      ),
    onSuccess: () => {
      setErrorMessage(null);
      invalidateAll();
    },
    onError: (err) => setErrorMessage(err.message),
  });

  const respondObservationMutation = useMutation({
    mutationFn: (obsId: string) =>
      accountingService.respondAuditObservation(
        activeOrganisationId!,
        activeEntityId!,
        obsId,
        {
          managementResponse:
            mgmtResponse || 'Management agrees and will pass adjusting entry.',
          status: 'RESPONDED',
        },
      ),
    onSuccess: () => invalidateAll(),
  });

  const createReportMutation = useMutation({
    mutationFn: () =>
      accountingService.createAuditReport(
        activeOrganisationId!,
        activeEntityId!,
        {
          engagementId: selectedEngagementId,
          pervasive: false,
          scopeLimitation: false,
          basisForOpinion,
          keyAuditMatters,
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
          title="Audit & Assurance"
          description="Audit planning, risk & materiality, sampling, vouching, working papers, observations, reports, and tamper-evident audit logs."
        />
        <EmptyState
          title="Select an organisation and legal entity first"
          description="Use the Administration workspace to select an active organisation and legal entity before starting an audit engagement."
        />
      </div>
    );
  }

  const currency = activeEntity.baseCurrency;
  const ws = workspaceQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & Assurance"
        description={`Engagement workspace and tamper-evident audit trail for ${activeEntity.name} (${currency})`}
      />

      {errorMessage ? (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['planning', 'Planning, Materiality & Risk'],
              ['programme', 'Programme, Sampling & Vouching'],
              ['papers', 'Working Papers & Observations'],
              ['reports', 'Audit Report & Tamper-Evident Log'],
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

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-600">Engagement:</span>
          <select
            value={selectedEngagementId}
            onChange={(e) => setSelectedEngagementId(e.target.value)}
            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          >
            <option value="">-- Select --</option>
            {(engagementsQuery.data ?? []).map((eng) => (
              <option key={eng.id} value={eng.id}>
                {eng.title} ({eng.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeTab === 'planning' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Audit Planning & Materiality">
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700">Scope</label>
                <textarea
                  rows={2}
                  value={scopeSummary}
                  onChange={(e) => setScopeSummary(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700">Benchmark</label>
                  <select
                    value={benchmark}
                    onChange={(e) =>
                      setBenchmark(
                        e.target.value as
                          | 'REVENUE'
                          | 'TOTAL_ASSETS'
                          | 'PROFIT_BEFORE_TAX'
                          | 'EQUITY',
                      )
                    }
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                  >
                    <option value="REVENUE">Revenue (1%)</option>
                    <option value="TOTAL_ASSETS">Total Assets (1%)</option>
                    <option value="PROFIT_BEFORE_TAX">Profit Before Tax (5%)</option>
                    <option value="EQUITY">Equity (2%)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700">
                    Benchmark Amount ({currency})
                  </label>
                  <input
                    value={benchmarkAmount}
                    onChange={(e) => setBenchmarkAmount(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                </div>
              </div>
              <Button
                onClick={() => createEngagementMutation.mutate()}
                disabled={createEngagementMutation.isPending}
              >
                Create Audit Plan & Compute Materiality
              </Button>
            </div>

            {ws ? (
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <div className="text-slate-500">Overall Materiality</div>
                  <div className="font-semibold tabular-nums">
                    {currency} {formatMinor(ws.overallMaterialityMinor)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Performance (75%)</div>
                  <div className="font-semibold tabular-nums">
                    {currency} {formatMinor(ws.performanceMaterialityMinor)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Clearly Trivial (5%)</div>
                  <div className="font-semibold tabular-nums">
                    {currency} {formatMinor(ws.clearlyTrivialMinor)}
                  </div>
                </div>
              </div>
            ) : null}
          </Panel>

          <Panel title="Risk Assessment & Internal Controls">
            {!selectedEngagementId ? (
              <p className="text-xs text-slate-600">
                Create or select an engagement to assess risks and internal controls.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700">Audit Area</label>
                    <input
                      value={riskArea}
                      onChange={(e) => setRiskArea(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700">Assertion</label>
                    <input
                      value={riskAssertion}
                      onChange={(e) => setRiskAssertion(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700">Inherent Risk</label>
                    <select
                      value={inherentRisk}
                      onChange={(e) =>
                        setInherentRisk(e.target.value as 'LOW' | 'MEDIUM' | 'HIGH')
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700">Control Risk</label>
                    <select
                      value={controlRisk}
                      onChange={(e) =>
                        setControlRisk(e.target.value as 'LOW' | 'MEDIUM' | 'HIGH')
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                    </select>
                  </div>
                </div>
                <Button
                  onClick={() => createRiskMutation.mutate()}
                  disabled={createRiskMutation.isPending}
                >
                  Evaluate Risk & Approach
                </Button>

                <div className="space-y-2 pt-2">
                  {(ws?.riskAssessments ?? []).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded border border-slate-200 px-2.5 py-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {r.area} — {r.assertion}
                        </div>
                        <div className="text-slate-500">
                          IR: {r.inherentRisk} | CR: {r.controlRisk} | DR: {r.detectionRisk}
                        </div>
                      </div>
                      <Badge tone={r.auditApproach === 'SUBSTANTIVE' ? 'warning' : 'neutral'}>
                        {r.auditApproach}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'programme' ? (
        <Panel title="Audit Programme, Sampling, Vouching & Verification">
          {!selectedEngagementId ? (
            <p className="text-xs text-slate-600">Select an engagement first.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <select
                  value={procedureType}
                  onChange={(e) =>
                    setProcedureType(
                      e.target.value as
                        | 'CONTROL_TEST'
                        | 'SUBSTANTIVE'
                        | 'VOUCHING'
                        | 'VERIFICATION',
                    )
                  }
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                >
                  <option value="CONTROL_TEST">Control Testing</option>
                  <option value="SUBSTANTIVE">Substantive Procedure</option>
                  <option value="VOUCHING">Vouching</option>
                  <option value="VERIFICATION">Verification</option>
                </select>
                <input
                  value={progArea}
                  onChange={(e) => setProgArea(e.target.value)}
                  placeholder="Area"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <input
                  value={populationCount}
                  onChange={(e) => setPopulationCount(e.target.value)}
                  placeholder="Population Count"
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
                <input
                  value={populationValue}
                  onChange={(e) => setPopulationValue(e.target.value)}
                  placeholder={`Population Value (${currency})`}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={procedureText}
                  onChange={(e) => setProcedureText(e.target.value)}
                  className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <Button
                  onClick={() => createProgrammeMutation.mutate()}
                  disabled={createProgrammeMutation.isPending}
                >
                  Add Procedure & Compute Sample
                </Button>
              </div>

              <div className="space-y-2">
                {(ws?.programmeItems ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 p-3"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        [{item.procedureType}] {item.area}
                      </div>
                      <div className="text-slate-600">{item.procedureText}</div>
                      <div className="text-slate-500">
                        Sampling: {item.samplingMethod} | Recommended Sample Size:{' '}
                        <span className="font-semibold tabular-nums">
                          {item.recommendedSampleSize}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={item.status === 'COMPLETED' ? 'success' : 'neutral'}>
                        {item.status}
                      </Badge>
                      {item.status !== 'COMPLETED' ? (
                        <Button
                          variant="secondary"
                          onClick={() => completeProgrammeMutation.mutate(item.id)}
                        >
                          Mark Completed
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      ) : null}

      {activeTab === 'papers' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Working Papers & Audit Evidence">
            {!selectedEngagementId ? (
              <p className="text-xs text-slate-600">Select an engagement first.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={wpRefCode}
                    onChange={(e) => setWpRefCode(e.target.value)}
                    placeholder="Ref Code"
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                  <input
                    value={wpTitle}
                    onChange={(e) => setWpTitle(e.target.value)}
                    placeholder="Title"
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <textarea
                  rows={2}
                  value={wpSummary}
                  onChange={(e) => setWpSummary(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <Button
                  onClick={() => createWorkingPaperMutation.mutate()}
                  disabled={createWorkingPaperMutation.isPending}
                >
                  Log Working Paper & Evidence
                </Button>
                <div className="space-y-2 pt-2">
                  {(ws?.workingPapers ?? []).map((wp) => (
                    <div
                      key={wp.id}
                      className="rounded border border-slate-200 p-2.5"
                    >
                      <div className="font-medium text-slate-900">
                        {wp.refCode} — {wp.title}
                      </div>
                      <div className="text-slate-600">{wp.evidenceSummary}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Exceptions, Observations & Management Responses">
            {!selectedEngagementId ? (
              <p className="text-xs text-slate-600">Select an engagement first.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={obsArea}
                    onChange={(e) => setObsArea(e.target.value)}
                    placeholder="Area"
                    className="rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                  <input
                    value={obsAmount}
                    onChange={(e) => setObsAmount(e.target.value)}
                    placeholder={`Exception (${currency})`}
                    className="rounded-md border border-slate-300 px-2.5 py-1.5 tabular-nums"
                  />
                </div>
                <textarea
                  rows={2}
                  value={obsText}
                  onChange={(e) => setObsText(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                />
                <Button
                  onClick={() => createObservationMutation.mutate()}
                  disabled={createObservationMutation.isPending}
                >
                  Log Audit Observation
                </Button>

                <div className="space-y-2 pt-2">
                  {(ws?.observations ?? []).map((obs) => (
                    <div
                      key={obs.id}
                      className="space-y-2 rounded border border-slate-200 p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-900">
                          {obs.area} ({currency} {formatMinor(obs.exceptionAmountMinor)})
                        </span>
                        <Badge tone={obs.status === 'OPEN' ? 'warning' : 'success'}>
                          {obs.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600">{obs.observationText}</p>
                      {obs.managementResponse ? (
                        <p className="rounded bg-slate-50 p-2 text-slate-700">
                          Response: {obs.managementResponse}
                        </p>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            value={mgmtResponse}
                            onChange={(e) => setMgmtResponse(e.target.value)}
                            placeholder="Enter management response..."
                            className="flex-1 rounded border border-slate-300 px-2 py-1"
                          />
                          <Button
                            variant="secondary"
                            onClick={() => respondObservationMutation.mutate(obs.id)}
                          >
                            Save Response
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'reports' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Audit Conclusions & Report">
            {!selectedEngagementId ? (
              <p className="text-xs text-slate-600">Select an engagement first.</p>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700">
                    Basis for Opinion
                  </label>
                  <textarea
                    rows={2}
                    value={basisForOpinion}
                    onChange={(e) => setBasisForOpinion(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700">
                    Key Audit Matters
                  </label>
                  <textarea
                    rows={2}
                    value={keyAuditMatters}
                    onChange={(e) => setKeyAuditMatters(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <Button
                  onClick={() => createReportMutation.mutate()}
                  disabled={createReportMutation.isPending}
                >
                  Evaluate Opinion & Issue Audit Report
                </Button>

                <div className="space-y-2 pt-2">
                  {(ws?.reports ?? []).map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          Opinion: {rep.opinionType}
                        </span>
                        <Badge tone="success">ISSUED</Badge>
                      </div>
                      <p className="mt-1 text-slate-700">{rep.basisForOpinion}</p>
                      {rep.keyAuditMatters ? (
                        <p className="mt-1 text-slate-600">
                          KAM: {rep.keyAuditMatters}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          <Panel title="Tamper-Evident Audit Log Chain">
            <div className="space-y-3 text-xs">
              {logsVerifyQuery.data ? (
                <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 p-3">
                  <div>
                    <div className="font-semibold text-slate-900">
                      Hash Chain Integrity:{' '}
                      {logsVerifyQuery.data.isValid ? 'VERIFIED' : 'TAMPERED'}
                    </div>
                    <div className="text-slate-600">
                      Chained Entries: {logsVerifyQuery.data.checkedCount} | Legacy
                      Unchained: {logsVerifyQuery.data.legacyUnchainedCount}
                    </div>
                  </div>
                  <Badge tone={logsVerifyQuery.data.isValid ? 'success' : 'warning'}>
                    {logsVerifyQuery.data.isValid ? 'VERIFIED' : 'ALERT'}
                  </Badge>
                </div>
              ) : null}

              <div className="max-h-64 space-y-1.5 overflow-y-auto">
                {(logsVerifyQuery.data?.recentLogs ?? []).map((log) => (
                  <div
                    key={log.id}
                    className="rounded border border-slate-200 px-2.5 py-2"
                  >
                    <div className="flex justify-between font-medium text-slate-900">
                      <span>
                        #{log.sequenceNumber ?? '—'} {log.action}
                      </span>
                      <span className="text-slate-500">{log.resourceType}</span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-slate-500">
                      {log.entryHash ?? 'legacy-unchained'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
