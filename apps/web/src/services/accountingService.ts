import type { VoucherLabScenario } from '@ledgerx/accounting-core';
import type {
  ConsolidatedSubsidiaryBreakdown,
  CrossStatementReconciliationReport,
  ExplainedMetric,
  FinancialStatementPackage,
  Ifrs18StatementPackage,
  ScheduleIIIDivision,
  ScheduleIIIStatementPackage,
} from '@ledgerx/reporting-core';
import type {
  AccountMappingSummary,
  AccountSummary,
  AdjustmentScheduleSummary,
  ApprovalRequestSummary,
  AuditEngagementSummary,
  AuditLogVerificationSummary,
  BudgetPlanSummary,
  BusinessOrderSummary,
  BusinessPartySummary,
  CapitalBudgetProjectSummary,
  CaroClauseAssessmentSummary,
  ConsolidationGroupSummary,
  DisclosureNoteSummary,
  EntityComplianceProfileSummary,
  ExamAttemptSummary,
  FixedAssetSummary,
  FxRateSummary,
  GstReconciliationEntrySummary,
  Ifrs18ConfigSummary,
  IncomeTaxComputationSummary,
  IntercompanyTxSummary,
  InventoryItemSummary,
  LearningCourseSummary,
  LearningProgressSummary,
  LearningQuestionSummary,
  LedgerReportResponse,
  PayrollRunSummary,
  ReconciliationRunSummary,
  ResponsibilityCentreSummary,
  SecurityPostureSummary,
  SourceDocumentSummary,
  TaxRuleSummary,
  TaxTransactionSummary,
  TreasuryAccountSummary,
  TrialBalanceReportResponse,
  VoucherSummary,
  WarehouseSummary,
} from '@ledgerx/shared';
import type {
  AddConsolidationMemberInput,
  CostingRequestInput,
  CreateAccountInput,
  CreateAdjustmentScheduleInput,
  CreateApprovalInput,
  CreateAuditEngagementInput,
  CreateAuditObservationInput,
  CreateAuditProgrammeItemInput,
  CreateAuditReportInput,
  CreateAuditRiskInput,
  CreateAuditWorkingPaperInput,
  CreateBudgetPlanInput,
  CreateBusinessOrderInput,
  CreateBusinessPartyInput,
  CreateCapitalProjectInput,
  CreateConsolidationGroupInput,
  CreateFixedAssetInput,
  CreateFxRateInput,
  CreateGstReconciliationInput,
  CreateIfrs18MpmInput,
  CreateIncomeTaxComputationInput,
  CreateIntercompanyInput,
  CreateInventoryItemInput,
  CreatePayrollRunInput,
  CreateResponsibilityCentreInput,
  CreateSourceDocumentInput,
  CreateTaxRuleInput,
  CreateTaxTransactionInput,
  CreateTreasuryAccountInput,
  CreateVoucherInput,
  CreateWarehouseInput,
  DecideApprovalInput,
  ForecastRequestInput,
  PostSourceDocumentInput,
  RespondAuditObservationInput,
  ReverseVoucherInput,
  RunAdjustmentInput,
  SettleBusinessOrderInput,
  SubmitExamAttemptInput,
  UpdateAuditProgrammeItemInput,
  UpsertAccountMappingInput,
  UpsertCaroClauseInput,
  UpsertComplianceProfileInput,
  UpsertDisclosureNoteInput,
  UpsertIfrs18ClassificationInput,
  UpsertIfrs18ConfigInput,
  UpsertLearningProgressInput,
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

  listAuditEngagements(
    organisationId: string,
    entityId: string,
  ): Promise<AuditEngagementSummary[]> {
    return apiRequest<AuditEngagementSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/audit/engagements`,
      { organisationId },
    );
  },

  createAuditEngagement(
    organisationId: string,
    entityId: string,
    input: CreateAuditEngagementInput,
  ): Promise<AuditEngagementSummary> {
    return apiRequest<AuditEngagementSummary>(
      `/organisations/${organisationId}/entities/${entityId}/audit/engagements`,
      {
        method: 'POST',
        organisationId,
        body: JSON.stringify(input),
      },
    );
  },

  getAuditWorkspace(
    organisationId: string,
    entityId: string,
    engagementId: string,
  ): Promise<{
    id: string;
    title: string;
    scopeSummary: string;
    overallMaterialityMinor: number;
    performanceMaterialityMinor: number;
    clearlyTrivialMinor: number;
    status: string;
    riskAssessments: Array<{
      id: string;
      area: string;
      assertion: string;
      controlDesignEffective: boolean;
      inherentRisk: string;
      controlRisk: string;
      detectionRisk: string;
      auditApproach: string;
    }>;
    programmeItems: Array<{
      id: string;
      procedureType: string;
      area: string;
      procedureText: string;
      samplingMethod: string;
      recommendedSampleSize: number;
      status: string;
      conclusion: string;
    }>;
    workingPapers: Array<{
      id: string;
      refCode: string;
      title: string;
      evidenceSummary: string;
      createdAt: string;
    }>;
    observations: Array<{
      id: string;
      area: string;
      severity: string;
      exceptionAmountMinor: number;
      observationText: string;
      managementResponse: string;
      status: string;
    }>;
    reports: Array<{
      id: string;
      opinionType: string;
      basisForOpinion: string;
      keyAuditMatters: string;
      issuedAt: string;
    }>;
  }> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/engagements/${engagementId}`,
      { organisationId },
    );
  },

  createAuditRisk(
    organisationId: string,
    entityId: string,
    input: CreateAuditRiskInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/risks`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  createAuditProgrammeItem(
    organisationId: string,
    entityId: string,
    input: CreateAuditProgrammeItemInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/programme`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  updateAuditProgrammeItem(
    organisationId: string,
    entityId: string,
    itemId: string,
    input: UpdateAuditProgrammeItemInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/programme/${itemId}`,
      { method: 'PATCH', organisationId, body: JSON.stringify(input) },
    );
  },

  createAuditWorkingPaper(
    organisationId: string,
    entityId: string,
    input: CreateAuditWorkingPaperInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/working-papers`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  createAuditObservation(
    organisationId: string,
    entityId: string,
    input: CreateAuditObservationInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/observations`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  respondAuditObservation(
    organisationId: string,
    entityId: string,
    observationId: string,
    input: RespondAuditObservationInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/observations/${observationId}/respond`,
      { method: 'PATCH', organisationId, body: JSON.stringify(input) },
    );
  },

  createAuditReport(
    organisationId: string,
    entityId: string,
    input: CreateAuditReportInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/reports`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  verifyAuditLogs(
    organisationId: string,
    entityId: string,
  ): Promise<
    AuditLogVerificationSummary & {
      recentLogs: Array<{
        id: string;
        sequenceNumber: number | null;
        action: string;
        resourceType: string;
        resourceId: string;
        entryHash: string | null;
        createdAt: string;
      }>;
    }
  > {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/audit/logs/verify`,
      { organisationId },
    );
  },

  listTaxRules(
    organisationId: string,
    entityId: string,
    jurisdiction?: string,
  ): Promise<TaxRuleSummary[]> {
    const query = jurisdiction ? `?jurisdiction=${encodeURIComponent(jurisdiction)}` : '';
    return apiRequest<TaxRuleSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/rules${query}`,
      { organisationId },
    );
  },

  createTaxRule(
    organisationId: string,
    entityId: string,
    input: CreateTaxRuleInput,
  ): Promise<TaxRuleSummary> {
    return apiRequest<TaxRuleSummary>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/rules`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listTaxTransactions(
    organisationId: string,
    entityId: string,
  ): Promise<TaxTransactionSummary[]> {
    return apiRequest<TaxTransactionSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/transactions`,
      { organisationId },
    );
  },

  createTaxTransaction(
    organisationId: string,
    entityId: string,
    input: CreateTaxTransactionInput,
  ): Promise<TaxTransactionSummary> {
    return apiRequest<TaxTransactionSummary>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/transactions`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listGstReconciliation(
    organisationId: string,
    entityId: string,
  ): Promise<GstReconciliationEntrySummary[]> {
    return apiRequest<GstReconciliationEntrySummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/gst-reconciliation`,
      { organisationId },
    );
  },

  createGstReconciliation(
    organisationId: string,
    entityId: string,
    input: CreateGstReconciliationInput,
  ): Promise<GstReconciliationEntrySummary> {
    return apiRequest<GstReconciliationEntrySummary>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/gst-reconciliation`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listIncomeTaxComputations(
    organisationId: string,
    entityId: string,
  ): Promise<IncomeTaxComputationSummary[]> {
    return apiRequest<IncomeTaxComputationSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/income-tax`,
      { organisationId },
    );
  },

  createIncomeTaxComputation(
    organisationId: string,
    entityId: string,
    input: CreateIncomeTaxComputationInput,
  ): Promise<IncomeTaxComputationSummary> {
    return apiRequest<IncomeTaxComputationSummary>(
      `/organisations/${organisationId}/entities/${entityId}/taxation/income-tax`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  getAnalysisRatios(
    organisationId: string,
    entityId: string,
    shares = 10000,
  ): Promise<ExplainedMetric[]> {
    return apiRequest<ExplainedMetric[]>(
      `/organisations/${organisationId}/entities/${entityId}/analysis/ratios?shares=${shares}`,
      { organisationId },
    );
  },

  listBudgets(
    organisationId: string,
    entityId: string,
  ): Promise<BudgetPlanSummary[]> {
    return apiRequest<BudgetPlanSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/analysis/budgets`,
      { organisationId },
    );
  },

  createBudget(
    organisationId: string,
    entityId: string,
    input: CreateBudgetPlanInput,
  ): Promise<BudgetPlanSummary> {
    return apiRequest<BudgetPlanSummary>(
      `/organisations/${organisationId}/entities/${entityId}/analysis/budgets`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  runForecast(
    organisationId: string,
    entityId: string,
    input: ForecastRequestInput,
  ): Promise<{
    periods: Array<{ periodNumber: number; projectedMinor: number }>;
    formula: string;
    sourceFigures: Record<string, number>;
  }> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/analysis/forecast`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  runCosting(
    organisationId: string,
    entityId: string,
    input: CostingRequestInput,
  ): Promise<{ pvRatioPct: number; metrics: ExplainedMetric[] }> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/analysis/costing`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listCapitalProjects(
    organisationId: string,
    entityId: string,
  ): Promise<CapitalBudgetProjectSummary[]> {
    return apiRequest<CapitalBudgetProjectSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/analysis/capital-budgeting`,
      { organisationId },
    );
  },

  createCapitalProject(
    organisationId: string,
    entityId: string,
    input: CreateCapitalProjectInput,
  ): Promise<CapitalBudgetProjectSummary & { metrics: ExplainedMetric[] }> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/analysis/capital-budgeting`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listBusinessParties(
    organisationId: string,
    entityId: string,
  ): Promise<BusinessPartySummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/parties`,
      { organisationId },
    );
  },

  createBusinessParty(
    organisationId: string,
    entityId: string,
    input: CreateBusinessPartyInput,
  ): Promise<BusinessPartySummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/parties`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listWarehouses(
    organisationId: string,
    entityId: string,
  ): Promise<WarehouseSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/warehouses`,
      { organisationId },
    );
  },

  createWarehouse(
    organisationId: string,
    entityId: string,
    input: CreateWarehouseInput,
  ): Promise<WarehouseSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/warehouses`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listInventory(
    organisationId: string,
    entityId: string,
  ): Promise<InventoryItemSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/inventory`,
      { organisationId },
    );
  },

  createInventoryItem(
    organisationId: string,
    entityId: string,
    input: CreateInventoryItemInput,
  ): Promise<InventoryItemSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/inventory`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listBusinessOrders(
    organisationId: string,
    entityId: string,
  ): Promise<BusinessOrderSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/orders`,
      { organisationId },
    );
  },

  createBusinessOrder(
    organisationId: string,
    entityId: string,
    input: CreateBusinessOrderInput,
  ): Promise<BusinessOrderSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/orders`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  settleBusinessOrder(
    organisationId: string,
    entityId: string,
    orderId: string,
    input: SettleBusinessOrderInput,
  ): Promise<BusinessOrderSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/orders/${orderId}/settle`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listTreasuryAccounts(
    organisationId: string,
    entityId: string,
  ): Promise<TreasuryAccountSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/treasury`,
      { organisationId },
    );
  },

  createTreasuryAccount(
    organisationId: string,
    entityId: string,
    input: CreateTreasuryAccountInput,
  ): Promise<TreasuryAccountSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/treasury`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listFixedAssets(
    organisationId: string,
    entityId: string,
  ): Promise<FixedAssetSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/fixed-assets`,
      { organisationId },
    );
  },

  createFixedAsset(
    organisationId: string,
    entityId: string,
    input: CreateFixedAssetInput,
  ): Promise<FixedAssetSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/fixed-assets`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listPayrollRuns(
    organisationId: string,
    entityId: string,
  ): Promise<PayrollRunSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/payroll`,
      { organisationId },
    );
  },

  createPayrollRun(
    organisationId: string,
    entityId: string,
    input: CreatePayrollRunInput,
  ): Promise<PayrollRunSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/payroll`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listResponsibilityCentres(
    organisationId: string,
    entityId: string,
  ): Promise<ResponsibilityCentreSummary[]> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/centres`,
      { organisationId },
    );
  },

  createResponsibilityCentre(
    organisationId: string,
    entityId: string,
    input: CreateResponsibilityCentreInput,
  ): Promise<ResponsibilityCentreSummary> {
    return apiRequest(
      `/organisations/${organisationId}/entities/${entityId}/business/centres`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listLearningCourses(track?: string): Promise<LearningCourseSummary[]> {
    const query = track ? `?track=${encodeURIComponent(track)}` : '';
    return apiRequest<LearningCourseSummary[]>(`/learning/courses${query}`);
  },

  listLearningQuestions(track?: string): Promise<LearningQuestionSummary[]> {
    const query = track ? `?track=${encodeURIComponent(track)}` : '';
    return apiRequest<LearningQuestionSummary[]>(`/learning/questions${query}`);
  },

  listLearningProgress(): Promise<LearningProgressSummary[]> {
    return apiRequest<LearningProgressSummary[]>('/learning/progress');
  },

  upsertLearningProgress(
    input: UpsertLearningProgressInput,
  ): Promise<LearningProgressSummary> {
    return apiRequest<LearningProgressSummary>('/learning/progress', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  listExamAttempts(): Promise<ExamAttemptSummary[]> {
    return apiRequest<ExamAttemptSummary[]>('/learning/attempts');
  },

  submitExamAttempt(input: SubmitExamAttemptInput): Promise<{
    attempt: ExamAttemptSummary;
    results: Array<{
      questionKey: string;
      topicTag: string;
      isCorrect: boolean;
      submittedAnswer: string;
      correctAnswer: string;
      explanation: string;
    }>;
  }> {
    return apiRequest('/learning/attempts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  listFxRates(organisationId: string): Promise<FxRateSummary[]> {
    return apiRequest<FxRateSummary[]>(
      `/organisations/${organisationId}/consolidation/fx-rates`,
      { organisationId },
    );
  },

  createFxRate(
    organisationId: string,
    input: CreateFxRateInput,
  ): Promise<FxRateSummary> {
    return apiRequest<FxRateSummary>(
      `/organisations/${organisationId}/consolidation/fx-rates`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listConsolidationGroups(
    organisationId: string,
  ): Promise<ConsolidationGroupSummary[]> {
    return apiRequest<ConsolidationGroupSummary[]>(
      `/organisations/${organisationId}/consolidation/groups`,
      { organisationId },
    );
  },

  createConsolidationGroup(
    organisationId: string,
    input: CreateConsolidationGroupInput,
  ): Promise<ConsolidationGroupSummary> {
    return apiRequest<ConsolidationGroupSummary>(
      `/organisations/${organisationId}/consolidation/groups`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  addConsolidationMember(
    organisationId: string,
    groupId: string,
    input: AddConsolidationMemberInput,
  ) {
    return apiRequest(
      `/organisations/${organisationId}/consolidation/groups/${groupId}/members`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  listIntercompany(
    organisationId: string,
    groupId: string,
  ): Promise<IntercompanyTxSummary[]> {
    return apiRequest<IntercompanyTxSummary[]>(
      `/organisations/${organisationId}/consolidation/groups/${groupId}/intercompany`,
      { organisationId },
    );
  },

  createIntercompany(
    organisationId: string,
    groupId: string,
    input: CreateIntercompanyInput,
  ): Promise<IntercompanyTxSummary> {
    return apiRequest<IntercompanyTxSummary>(
      `/organisations/${organisationId}/consolidation/groups/${groupId}/intercompany`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  getConsolidatedReport(
    organisationId: string,
    groupId: string,
  ): Promise<{
    groupId: string;
    groupName: string;
    reportingFramework: string;
    locale: string;
    localizedReportDate: string;
    reportingCurrency: string;
    totalAssetsMinor: number;
    totalLiabilitiesMinor: number;
    totalEquityMinor: number;
    totalRevenueMinor: number;
    totalExpensesMinor: number;
    netIncomeMinor: number;
    totalNciMinor: number;
    totalFctrMinor: number;
    eliminatedRevenueExpenseMinor: number;
    eliminatedAssetLiabilityMinor: number;
    subsidiaries: ConsolidatedSubsidiaryBreakdown[];
  }> {
    return apiRequest(
      `/organisations/${organisationId}/consolidation/groups/${groupId}/report`,
      { organisationId },
    );
  },

  getSecurityPosture(): Promise<SecurityPostureSummary> {
    return apiRequest<SecurityPostureSummary>('/health/security-posture');
  },

  listApprovals(
    organisationId: string,
    entityId: string,
  ): Promise<ApprovalRequestSummary[]> {
    return apiRequest<ApprovalRequestSummary[]>(
      `/organisations/${organisationId}/entities/${entityId}/approvals`,
      { organisationId },
    );
  },

  createApproval(
    organisationId: string,
    entityId: string,
    input: CreateApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    return apiRequest<ApprovalRequestSummary>(
      `/organisations/${organisationId}/entities/${entityId}/approvals`,
      { method: 'POST', organisationId, body: JSON.stringify(input) },
    );
  },

  decideApproval(
    organisationId: string,
    entityId: string,
    approvalId: string,
    input: DecideApprovalInput,
  ): Promise<ApprovalRequestSummary> {
    return apiRequest<ApprovalRequestSummary>(
      `/organisations/${organisationId}/entities/${entityId}/approvals/${approvalId}/decide`,
      { method: 'PATCH', organisationId, body: JSON.stringify(input) },
    );
  },
};
