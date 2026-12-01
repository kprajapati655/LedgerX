import type { VoucherLabScenario } from '@ledgerx/accounting-core';
import type {
  CrossStatementReconciliationReport,
  FinancialStatementPackage,
  Ifrs18StatementPackage,
  ScheduleIIIDivision,
  ScheduleIIIStatementPackage,
} from '@ledgerx/reporting-core';
import type {
  AccountMappingSummary,
  AccountSummary,
  AdjustmentScheduleSummary,
  CaroClauseAssessmentSummary,
  DisclosureNoteSummary,
  EntityComplianceProfileSummary,
  Ifrs18ConfigSummary,
  LedgerReportResponse,
  ReconciliationRunSummary,
  SourceDocumentSummary,
  TrialBalanceReportResponse,
  VoucherSummary,
} from '@ledgerx/shared';
import type {
  CreateAccountInput,
  CreateAdjustmentScheduleInput,
  CreateIfrs18MpmInput,
  CreateSourceDocumentInput,
  CreateVoucherInput,
  PostSourceDocumentInput,
  ReverseVoucherInput,
  RunAdjustmentInput,
  UpsertAccountMappingInput,
  UpsertCaroClauseInput,
  UpsertComplianceProfileInput,
  UpsertDisclosureNoteInput,
  UpsertIfrs18ClassificationInput,
  UpsertIfrs18ConfigInput,
  VerifyExtractionInput,
} from '@ledgerx/validation';
import { apiRequest } from './apiClient';

export const accountingService = {
  listAccounts(organisationId: string, entityId: string): Promise<AccountSummary[]> {
    return apiRequest<AccountSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/accounts`,
      { organisationId },
    );
  },

  createAccount(
    organisationId: string,
    entityId: string,
    input: CreateAccountInput,
  ): Promise<AccountSummary> {
    return apiRequest<AccountSummary>(
      `/organisations/${organisationId}/entities/${entityId}/accounts`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  seedStarterAccounts(
    organisationId: string,
    entityId: string,
  ): Promise<AccountSummary[]> {
    return apiRequest<AccountSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/accounts/seed-default`,
      {
        method: 'POST',
        organisationId,
      },
    );
  },

  listVouchers(organisationId: string, entityId: string): Promise<VoucherSummary[]> {
    return apiRequest<VoucherSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers`,
      { organisationId },
    );
  },

  createVoucher(
    organisationId: string,
    entityId: string,
    input: CreateVoucherInput,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  postVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers/${voucherId}/post`,
      {
        method: 'POST',
        organisationId,
      },
    );
  },

  reverseVoucher(
    organisationId: string,
    entityId: string,
    voucherId: string,
    input: ReverseVoucherInput,
  ): Promise<VoucherSummary> {
    return apiRequest<VoucherSummary>(
      `/organisations/${organisationId}/entities/${entityId}/vouchers/${voucherId}/reverse`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getAccountLedger(
    organisationId: string,
    entityId: string,
    accountId: string,
  ): Promise<LedgerReportResponse> {
    return apiRequest<LedgerReportResponse>(
      `/organisations/${organisationId}/entities/${entityId}/ledger?accountId=${encodeURIComponent(accountId)}`,
      { organisationId },
    );
  },

  getTrialBalance(
    organisationId: string,
    entityId: string,
  ): Promise<TrialBalanceReportResponse> {
    return apiRequest<TrialBalanceReportResponse>(
      `/organisations/${organisationId}/entities/${entityId}/trial-balance`,
      { organisationId },
    );
  },

  listAdjustmentSchedules(
    organisationId: string,
    entityId: string,
  ): Promise<AdjustmentScheduleSummary[]> {
    return apiRequest<AdjustmentScheduleSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/adjustments`,
      { organisationId },
    );
  },

  createAdjustmentSchedule(
    organisationId: string,
    entityId: string,
    input: CreateAdjustmentScheduleInput,
  ): Promise<AdjustmentScheduleSummary> {
    return apiRequest<AdjustmentScheduleSummary>(
      `/organisations/${organisationId}/entities/${entityId}/adjustments`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  runAdjustmentForPeriod(
    organisationId: string,
    entityId: string,
    scheduleId: string,
    input: RunAdjustmentInput,
  ): Promise<AdjustmentScheduleSummary> {
    return apiRequest<AdjustmentScheduleSummary>(
      `/organisations/${organisationId}/entities/${entityId}/adjustments/${scheduleId}/run`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getFinancialStatementStudio(
    organisationId: string,
    entityId: string,
  ): Promise<FinancialStatementPackage> {
    return apiRequest<FinancialStatementPackage>(
      `/organisations/${organisationId}/entities/${entityId}/financial-statements/studio`,
      { organisationId },
    );
  },

  listAccountMappings(
    organisationId: string,
    entityId: string,
  ): Promise<AccountMappingSummary[]> {
    return apiRequest<AccountMappingSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/financial-statements/mappings`,
      { organisationId },
    );
  },

  upsertAccountMapping(
    organisationId: string,
    entityId: string,
    input: UpsertAccountMappingInput,
  ): Promise<AccountMappingSummary> {
    return apiRequest<AccountMappingSummary>(
      `/organisations/${organisationId}/entities/${entityId}/financial-statements/mappings`,
      {
        method: 'PUT',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  upsertDisclosureNote(
    organisationId: string,
    entityId: string,
    input: UpsertDisclosureNoteInput,
  ): Promise<DisclosureNoteSummary> {
    return apiRequest<DisclosureNoteSummary>(
      `/organisations/${organisationId}/entities/${entityId}/financial-statements/notes`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getLiveReconciliation(
    organisationId: string,
    entityId: string,
  ): Promise<CrossStatementReconciliationReport> {
    return apiRequest<CrossStatementReconciliationReport>(
      `/organisations/${organisationId}/entities/${entityId}/reconciliation/live`,
      { organisationId },
    );
  },

  recordReconciliationRun(
    organisationId: string,
    entityId: string,
  ): Promise<{
    run: ReconciliationRunSummary;
    report: CrossStatementReconciliationReport;
  }> {
    return apiRequest<{
      run: ReconciliationRunSummary;
      report: CrossStatementReconciliationReport;
    }>(
      `/organisations/${organisationId}/entities/${entityId}/reconciliation/run`,
      {
        method: 'POST',
        organisationId,
      },
    );
  },

  listReconciliationHistory(
    organisationId: string,
    entityId: string,
  ): Promise<ReconciliationRunSummary[]> {
    return apiRequest<ReconciliationRunSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/reconciliation/history`,
      { organisationId },
    );
  },

  getScheduleIIIProfile(
    organisationId: string,
    entityId: string,
  ): Promise<EntityComplianceProfileSummary | null> {
    return apiRequest<EntityComplianceProfileSummary | null>(
      `/organisations/${organisationId}/entities/${entityId}/schedule-iii/profile`,
      { organisationId },
    );
  },

  upsertScheduleIIIProfile(
    organisationId: string,
    entityId: string,
    input: UpsertComplianceProfileInput,
  ): Promise<EntityComplianceProfileSummary> {
    return apiRequest<EntityComplianceProfileSummary>(
      `/organisations/${organisationId}/entities/${entityId}/schedule-iii/profile`,
      {
        method: 'PUT',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getScheduleIIIStatements(
    organisationId: string,
    entityId: string,
    division?: ScheduleIIIDivision,
  ): Promise<ScheduleIIIStatementPackage> {
    const qs = division ? `?division=${division}` : '';
    return apiRequest<ScheduleIIIStatementPackage>(
      `/organisations/${organisationId}/entities/${entityId}/schedule-iii/statements${qs}`,
      { organisationId },
    );
  },

  listCaroAssessments(
    organisationId: string,
    entityId: string,
  ): Promise<CaroClauseAssessmentSummary[]> {
    return apiRequest<CaroClauseAssessmentSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/schedule-iii/caro`,
      { organisationId },
    );
  },

  upsertCaroAssessment(
    organisationId: string,
    entityId: string,
    input: UpsertCaroClauseInput,
  ): Promise<CaroClauseAssessmentSummary> {
    return apiRequest<CaroClauseAssessmentSummary>(
      `/organisations/${organisationId}/entities/${entityId}/schedule-iii/caro`,
      {
        method: 'PUT',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getIfrs18Config(
    organisationId: string,
    entityId: string,
  ): Promise<Ifrs18ConfigSummary | null> {
    return apiRequest<Ifrs18ConfigSummary | null>(
      `/organisations/${organisationId}/entities/${entityId}/ifrs18/config`,
      { organisationId },
    );
  },

  upsertIfrs18Config(
    organisationId: string,
    entityId: string,
    input: UpsertIfrs18ConfigInput,
  ): Promise<Ifrs18ConfigSummary> {
    return apiRequest<Ifrs18ConfigSummary>(
      `/organisations/${organisationId}/entities/${entityId}/ifrs18/config`,
      {
        method: 'PUT',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  upsertIfrs18Classification(
    organisationId: string,
    entityId: string,
    input: UpsertIfrs18ClassificationInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/ifrs18/classifications`,
      {
        method: 'PUT',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  createIfrs18Mpm(
    organisationId: string,
    entityId: string,
    input: CreateIfrs18MpmInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/ifrs18/mpms`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getIfrs18Statement(
    organisationId: string,
    entityId: string,
    periodStartDate?: string,
  ): Promise<Ifrs18StatementPackage> {
    const qs = periodStartDate
      ? `?periodStartDate=${encodeURIComponent(periodStartDate)}`
      : '';
    return apiRequest<Ifrs18StatementPackage>(
      `/organisations/${organisationId}/entities/${entityId}/ifrs18/statement${qs}`,
      { organisationId },
    );
  },

  listVoucherLabScenarios(
    organisationId: string,
    entityId: string,
  ): Promise<VoucherLabScenario[]> {
    return apiRequest<VoucherLabScenario[]>(
      `/organisations/${organisationId}/entities/${entityId}/voucher-lab/scenarios`,
      { organisationId },
    );
  },

  listSourceDocuments(
    organisationId: string,
    entityId: string,
  ): Promise<SourceDocumentSummary[]> {
    return apiRequest<SourceDocumentSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/voucher-lab/documents`,
      { organisationId },
    );
  },

  createSourceDocument(
    organisationId: string,
    entityId: string,
    input: CreateSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    return apiRequest<SourceDocumentSummary>(
      `/organisations/${organisationId}/entities/${entityId}/voucher-lab/documents`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  verifySourceDocument(
    organisationId: string,
    entityId: string,
    documentId: string,
    input: VerifyExtractionInput,
  ): Promise<SourceDocumentSummary> {
    return apiRequest<SourceDocumentSummary>(
      `/organisations/${organisationId}/entities/${entityId}/voucher-lab/documents/${documentId}/verify`,
      {
        method: 'PATCH',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  postSourceDocument(
    organisationId: string,
    entityId: string,
    documentId: string,
    input: PostSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    return apiRequest<SourceDocumentSummary>(
      `/organisations/${organisationId}/entities/${entityId}/voucher-lab/documents/${documentId}/post`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },
};
