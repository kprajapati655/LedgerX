import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Landmark } from 'lucide-react';
import type {
  CompanyClassification,
  ScheduleIIIDivision,
} from '@ledgerx/reporting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { useTenantContext } from '../../hooks/useTenantContext';
import { accountingService } from '../../services/accountingService';
import { ApiError } from '../../services/apiClient';
import { formatMinor, parseMajorToMinor } from '../../utils/money';

type ScheduleTab = 'profile' | 'balance-sheet' | 'profit-loss' | 'caro';

export function ScheduleIIIPage() {
  const { isAuthenticated } = useAuth();
  const { activeOrganisation, activeEntity } = useTenantContext();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<ScheduleTab>('profile');
  const [division, setDivision] = useState<ScheduleIIIDivision>('DIVISION_II');
  const [companyType, setCompanyType] = useState<CompanyClassification>('PRIVATE');
  const [isIndAs, setIsIndAs] = useState(true);
  const [isNbfc, setIsNbfc] = useState(false);
  const [isSmallCompany, setIsSmallCompany] = useState(false);
  const [paidUpMajor, setPaidUpMajor] = useState('1000000.00');
  const [borrowingsMajor, setBorrowingsMajor] = useState('0.00');
  const [turnoverMajor, setTurnoverMajor] = useState('5000000.00');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const statementsQuery = useQuery({
    queryKey: ['schedule-iii-statements', activeOrganisation?.id, activeEntity?.id, division],
    queryFn: () =>
      accountingService.getScheduleIIIStatements(
        activeOrganisation!.id,
        activeEntity!.id,
        division,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const caroQuery = useQuery({
    queryKey: ['schedule-iii-caro', activeOrganisation?.id, activeEntity?.id],
    queryFn: () =>
      accountingService.listCaroAssessments(
        activeOrganisation!.id,
        activeEntity!.id,
      ),
    enabled: Boolean(isAuthenticated && activeOrganisation && activeEntity),
  });

  const saveProfileMutation = useMutation({
    mutationFn: () => {
      const paidUpMinor = parseMajorToMinor(paidUpMajor);
      const borrowingsMinor = parseMajorToMinor(borrowingsMajor);
      const turnoverMinor = parseMajorToMinor(turnoverMajor);
      if (
        Number.isNaN(paidUpMinor) ||
        Number.isNaN(borrowingsMinor) ||
        Number.isNaN(turnoverMinor)
      ) {
        throw new Error('Threshold amounts must be valid decimal values');
      }
      return accountingService.upsertScheduleIIIProfile(
        activeOrganisation!.id,
        activeEntity!.id,
        {
          division,
          amendmentVersion: 'MCA-2021',
          companyType,
          isIndAsApplicable: isIndAs,
          isNbfc,
          isSmallCompany,
          paidUpCapitalAndReservesMinor: paidUpMinor,
          totalBorrowingsMinor: borrowingsMinor,
          turnoverMinor,
        },
      );
    },
    onSuccess: async () => {
      setErrorText(null);
      setFeedback('Schedule III & CARO compliance profile saved.');
      await queryClient.invalidateQueries({
        queryKey: ['schedule-iii-statements', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setFeedback(null);
      setErrorText(err instanceof Error ? err.message : 'Failed to save profile');
    },
  });

  const upsertCaroMutation = useMutation({
    mutationFn: (input: {
      clauseNumber: string;
      title: string;
      status: 'COMPLIANT' | 'EXCEPTION' | 'NOT_APPLICABLE';
      remarks: string;
    }) =>
      accountingService.upsertCaroAssessment(
        activeOrganisation!.id,
        activeEntity!.id,
        input,
      ),
    onSuccess: async () => {
      setErrorText(null);
      await queryClient.invalidateQueries({
        queryKey: ['schedule-iii-caro', activeOrganisation?.id, activeEntity?.id],
      });
    },
    onError: (err) => {
      setErrorText(err instanceof ApiError ? err.message : 'Failed to save clause');
    },
  });

  if (!isAuthenticated || !activeOrganisation || !activeEntity) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Standards & Formats · Phase 10"
          title="Schedule III & CARO 2020"
          description="Companies Act, 2013 Division I (AS), Division II (Ind AS), Division III (NBFC), and CARO 2020 applicability."
        />
        <Panel>
          <EmptyState
            icon={<Landmark className="h-4 w-4" />}
            title="Select an organisation and legal entity first"
            prerequisite="Requires Phase 2–7 Setup"
            description="Sign in and select an active entity to evaluate Schedule III division format and CARO 2020 applicability."
          />
        </Panel>
      </div>
    );
  }

  const pkg = statementsQuery.data;
  const savedCaroMap = new Map(
    (caroQuery.data ?? []).map((c) => [c.clauseNumber, c]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Standards & Formats · ${activeEntity.code}`}
        title="Schedule III & CARO 2020"
        description={`${activeEntity.legalName} · Jurisdiction: ${activeEntity.legalJurisdiction} · Currency: ${activeEntity.baseCurrency}`}
        actions={
          pkg ? (
            <div className="flex items-center gap-2">
              <Badge tone="active">{pkg.division}</Badge>
              <Badge tone={pkg.applicability.caroApplicable ? 'warning' : 'success'}>
                {pkg.applicability.caroApplicable ? 'CARO Applicable' : 'CARO Exempt'}
              </Badge>
            </div>
          ) : undefined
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

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {(
          [
            { id: 'profile', label: 'Applicability & CARO Profile' },
            { id: 'balance-sheet', label: 'Schedule III Balance Sheet' },
            { id: 'profit-loss', label: 'Schedule III P&L' },
            { id: 'caro', label: 'CARO 2020 Checklist' },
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

      {tab === 'profile' && (
        <div className="space-y-6">
          <Panel
            title="Company-Specific Applicability Profile"
            description="Configure division, legal classification, and CARO 2020 statutory thresholds"
          >
            <form
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                saveProfileMutation.mutate();
              }}
            >
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Schedule III Division
                </label>
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value as ScheduleIIIDivision)}
                  className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="DIVISION_I">Division I (AS Companies)</option>
                  <option value="DIVISION_II">Division II (Ind AS Companies)</option>
                  <option value="DIVISION_III">Division III (NBFC Ind AS)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Company Classification
                </label>
                <select
                  value={companyType}
                  onChange={(e) =>
                    setCompanyType(e.target.value as CompanyClassification)
                  }
                  className="mt-1 block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="PRIVATE">Private Limited</option>
                  <option value="PUBLIC">Public Limited</option>
                  <option value="NBFC">NBFC</option>
                  <option value="OPC">One Person Company (OPC)</option>
                  <option value="SECTION_8">Section 8 Company</option>
                  <option value="BANKING">Banking Company</option>
                  <option value="INSURANCE">Insurance Company</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Paid-Up Capital &amp; Reserves ({activeEntity.baseCurrency})
                </label>
                <input
                  value={paidUpMajor}
                  onChange={(e) => setPaidUpMajor(e.target.value)}
                  className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Total Borrowings ({activeEntity.baseCurrency})
                </label>
                <input
                  value={borrowingsMajor}
                  onChange={(e) => setBorrowingsMajor(e.target.value)}
                  className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Total Revenue / Turnover ({activeEntity.baseCurrency})
                </label>
                <input
                  value={turnoverMajor}
                  onChange={(e) => setTurnoverMajor(e.target.value)}
                  className="num-tabular mt-1 block w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 sm:col-span-2 lg:col-span-3">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isIndAs}
                    onChange={(e) => setIsIndAs(e.target.checked)}
                  />
                  Ind AS Applicable
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isNbfc}
                    onChange={(e) => setIsNbfc(e.target.checked)}
                  />
                  NBFC
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isSmallCompany}
                    onChange={(e) => setIsSmallCompany(e.target.checked)}
                  />
                  Small Company (Sec 2(85))
                </label>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={saveProfileMutation.isPending}
                >
                  Save Profile
                </Button>
              </div>
            </form>
          </Panel>

          {pkg && (
            <Panel title="Applicability & Compliance Evaluation">
              <div className="space-y-2 text-xs">
                <p className="font-medium text-slate-900">
                  Recommended Format: {pkg.applicability.recommendedDivision} (Amendment{' '}
                  {pkg.amendmentVersion})
                </p>
                <p className="text-slate-700">{pkg.applicability.reason}</p>
                {pkg.validations.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {pkg.validations.map((v) => (
                      <li key={v.code}>
                        <Badge tone={v.severity === 'ERROR' ? 'error' : 'warning'}>
                          {v.severity}: {v.message}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}

      {tab === 'balance-sheet' && pkg && (
        <Panel
          title={`Schedule III Balance Sheet (${pkg.division})`}
          headerAction={
            <Badge tone={pkg.isCompliant ? 'success' : 'error'}>
              {pkg.isCompliant ? 'Compliant' : 'Validation Error'}
            </Badge>
          }
        >
          <ScheduleTable
            rows={pkg.balanceSheetRows}
            currency={activeEntity.baseCurrency}
            emptyText="No balances recorded."
          />
        </Panel>
      )}

      {tab === 'profit-loss' && pkg && (
        <Panel title={`Schedule III Statement of Profit & Loss (${pkg.division})`}>
          <ScheduleTable
            rows={pkg.profitAndLossRows}
            currency={activeEntity.baseCurrency}
            emptyText="No income or expenses recorded."
          />
        </Panel>
      )}

      {tab === 'caro' && pkg && (
        <Panel title="CARO 2020 Clause-by-Clause Assessment">
          {!pkg.applicability.caroApplicable ? (
            <EmptyState
              title="CARO 2020 Not Applicable"
              description={pkg.applicability.reason}
            />
          ) : (
            <div className="space-y-3">
              {pkg.applicability.applicableClauses.map((clause) => {
                const existing = savedCaroMap.get(clause.clauseNumber);
                return (
                  <div
                    key={clause.clauseNumber}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 bg-slate-50/60 p-3 text-xs"
                  >
                    <div className="max-w-2xl">
                      <p className="font-semibold text-slate-900">
                        Clause {clause.clauseNumber} — {clause.title}
                      </p>
                      <p className="mt-0.5 text-slate-600">{clause.summary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          existing?.status === 'COMPLIANT'
                            ? 'success'
                            : existing?.status === 'EXCEPTION'
                              ? 'error'
                              : 'neutral'
                        }
                      >
                        {existing?.status ?? 'PENDING'}
                      </Badge>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          upsertCaroMutation.mutate({
                            clauseNumber: clause.clauseNumber,
                            title: clause.title,
                            status: 'COMPLIANT',
                            remarks: 'Verified against books and records.',
                          })
                        }
                      >
                        Mark Compliant
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

function ScheduleTable({
  rows,
  currency,
  emptyText,
}: {
  rows: readonly {
    code: string;
    label: string;
    section: string;
    currentMinor: number;
    comparativeMinor: number;
  }[];
  currency: string;
  emptyText: string;
}) {
  if (rows.length === 0) {
    return <p className="text-xs text-slate-500">{emptyText}</p>;
  }

  return (
    <table className="w-full border-collapse text-left text-xs">
      <thead>
        <tr className="border-b border-slate-200 text-slate-500">
          <th className="py-2 pr-3 font-medium">Section</th>
          <th className="py-2 pr-3 font-medium">Particulars</th>
          <th className="py-2 pr-3 text-right font-medium">
            Current ({currency})
          </th>
          <th className="py-2 text-right font-medium">
            Comparative ({currency})
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {rows.map((row, idx) => (
          <tr key={`${row.code}-${idx}`}>
            <td className="py-2 pr-3 text-slate-500">{row.section}</td>
            <td className="py-2 pr-3 font-medium text-slate-900">{row.label}</td>
            <td className="num-tabular py-2 pr-3 text-right font-medium text-slate-900">
              {formatMinor(row.currentMinor)}
            </td>
            <td className="num-tabular py-2 text-right text-slate-600">
              {formatMinor(row.comparativeMinor)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
