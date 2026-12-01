export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | (string & {});

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

export interface HealthStatus {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type RoleCode = 'OWNER' | 'ADMIN' | 'ACCOUNTANT' | 'AUDITOR' | 'VIEWER';

export type PermissionCode =
  | 'org:read'
  | 'org:manage'
  | 'entity:read'
  | 'entity:manage'
  | 'period:lock'
  | 'audit:read'
  | 'account:read'
  | 'account:manage'
  | 'voucher:read'
  | 'voucher:create'
  | 'voucher:post'
  | 'voucher:reverse'
  | 'ledger:read'
  | 'adjustment:read'
  | 'adjustment:manage'
  | 'adjustment:post'
  | 'reporting:read'
  | 'reporting:manage'
  | 'standards:read'
  | 'standards:manage';

export type AccountingFrameworkCode = 'IFRS' | 'IND_AS' | 'US_GAAP';
export type FinancialYearStatusCode = 'OPEN' | 'CLOSED';
export type AccountingPeriodStatusCode = 'OPEN' | 'LOCKED' | 'CLOSED';

export interface OrganisationMembership {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  roleCode: RoleCode;
  permissions: PermissionCode[];
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  memberships: OrganisationMembership[];
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface OrganisationSummary {
  id: string;
  name: string;
  slug: string;
  roleCode: RoleCode;
  createdAt: string;
}

export interface BranchSummary {
  id: string;
  entityId: string;
  code: string;
  name: string;
  isHeadOffice: boolean;
}

export interface EntitySummary {
  id: string;
  organisationId: string;
  code: string;
  name: string;
  legalName: string;
  accountingFramework: AccountingFrameworkCode;
  legalJurisdiction: string;
  baseCurrency: string;
  isActive: boolean;
  branches?: BranchSummary[];
}

export interface AccountingPeriodSummary {
  id: string;
  financialYearId: string;
  periodNumber: number;
  label: string;
  startDate: string;
  endDate: string;
  status: AccountingPeriodStatusCode;
}

export interface FinancialYearSummary {
  id: string;
  entityId: string;
  label: string;
  startDate: string;
  endDate: string;
  status: FinancialYearStatusCode;
  periods: AccountingPeriodSummary[];
}

export type AccountTypeCode = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
export type NormalBalanceCode = 'DEBIT' | 'CREDIT';
export type AccountClassificationCode = 'CURRENT' | 'NON_CURRENT';
export type VoucherStatusCode = 'DRAFT' | 'POSTED' | 'REVERSED';
export type VoucherTypeCode =
  | 'SALES'
  | 'PURCHASE'
  | 'RECEIPT'
  | 'PAYMENT'
  | 'CONTRA'
  | 'JOURNAL'
  | 'DEBIT_NOTE'
  | 'CREDIT_NOTE'
  | 'CASH'
  | 'BANK'
  | 'ADJUSTMENT'
  | 'OPENING_BALANCE'
  | 'REVERSAL';

export interface AccountSummary {
  id: string;
  entityId: string;
  parentId: string | null;
  code: string;
  name: string;
  type: AccountTypeCode;
  normalBalance: NormalBalanceCode;
  classification: AccountClassificationCode | null;
  isGroup: boolean;
  isSystem: boolean;
  isActive: boolean;
  openingBalanceMinor: number;
  openingBalanceSide: NormalBalanceCode;
}

export interface VoucherLineSummary {
  id: string;
  lineNumber: number;
  accountId: string;
  accountCode: string;
  accountName: string;
  debitMinor: number;
  creditMinor: number;
  narration: string | null;
}

export interface VoucherSummary {
  id: string;
  entityId: string;
  financialYearId: string;
  accountingPeriodId: string;
  branchId: string | null;
  voucherNumber: string;
  voucherType: VoucherTypeCode;
  entryDate: string;
  narration: string;
  status: VoucherStatusCode;
  totalDebitMinor: number;
  totalCreditMinor: number;
  postedAt: string | null;
  reversedByVoucherId: string | null;
  lines: VoucherLineSummary[];
}

export interface LedgerEntryRow {
  entryId: string;
  voucherId: string;
  voucherNumber: string;
  voucherType: string;
  entryDate: string;
  narration: string;
  debitMinor: number;
  creditMinor: number;
  runningBalanceMinor: number;
  runningBalanceSide: NormalBalanceCode;
}

export interface LedgerReportResponse {
  account: AccountSummary;
  openingBalanceMinor: number;
  openingBalanceSide: NormalBalanceCode;
  totalDebitMinor: number;
  totalCreditMinor: number;
  closingBalanceMinor: number;
  closingBalanceSide: NormalBalanceCode;
  rows: LedgerEntryRow[];
}

export interface TrialBalanceLineResponse {
  accountId: string;
  code: string;
  name: string;
  type: AccountTypeCode;
  openingDebitMinor: number;
  openingCreditMinor: number;
  periodDebitMinor: number;
  periodCreditMinor: number;
  closingDebitMinor: number;
  closingCreditMinor: number;
}

export interface TrialBalanceReportResponse {
  lines: TrialBalanceLineResponse[];
  totalOpeningDebitMinor: number;
  totalOpeningCreditMinor: number;
  totalPeriodDebitMinor: number;
  totalPeriodCreditMinor: number;
  totalClosingDebitMinor: number;
  totalClosingCreditMinor: number;
  differenceMinor: number;
  isBalanced: boolean;
}

export type AdjustmentTypeCode =
  | 'DEPRECIATION'
  | 'AMORTISATION'
  | 'ACCRUAL'
  | 'PREPAYMENT'
  | 'PROVISION'
  | 'BAD_DEBTS'
  | 'ECL'
  | 'IMPAIRMENT'
  | 'INVENTORY'
  | 'DEFERRED_TAX'
  | 'CURRENT_TAX'
  | 'FOREIGN_EXCHANGE'
  | 'LEASE'
  | 'EMPLOYEE_BENEFITS'
  | 'FAIR_VALUE';

export type DepreciationMethodCode = 'STRAIGHT_LINE' | 'WRITTEN_DOWN_VALUE';

export interface AdjustmentRunSummary {
  id: string;
  scheduleId: string;
  accountingPeriodId: string;
  periodLabel: string;
  voucherId: string;
  voucherNumber: string;
  amountMinor: number;
  runDate: string;
}

export interface AdjustmentScheduleSummary {
  id: string;
  entityId: string;
  name: string;
  adjustmentType: AdjustmentTypeCode;
  method: DepreciationMethodCode | null;
  standardReference: string | null;
  debitAccountId: string;
  debitAccountCode: string;
  debitAccountName: string;
  creditAccountId: string;
  creditAccountCode: string;
  creditAccountName: string;
  totalAmountMinor: number;
  residualValueMinor: number;
  usefulLifePeriods: number;
  annualRateBps: number | null;
  recognizedMinor: number;
  periodsRun: number;
  isActive: boolean;
  runs: AdjustmentRunSummary[];
}

export interface AccountMappingSummary {
  id: string;
  entityId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountTypeCode;
  lineCategory: string;
  noteNumber: string | null;
  displayOrder: number;
}

export interface DisclosureNoteSummary {
  id: string;
  entityId: string;
  noteKey: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface ReconciliationRunSummary {
  id: string;
  entityId: string;
  asOfDate: string | null;
  isReadyForRelease: boolean;
  passedCount: number;
  failedCount: number;
  warningCount: number;
  createdAt: string;
}

export interface AccountingPolicySummary {
  id: string;
  entityId: string;
  standardId: string;
  standardIdentifier: string;
  standardTitle: string;
  policyTitle: string;
  policyText: string;
  effectiveDate: string;
  updatedAt: string;
}

export interface EntityComplianceProfileSummary {
  id: string;
  entityId: string;
  division: 'DIVISION_I' | 'DIVISION_II' | 'DIVISION_III';
  amendmentVersion: string;
  companyType: 'PUBLIC' | 'PRIVATE' | 'OPC' | 'SECTION_8' | 'BANKING' | 'INSURANCE' | 'NBFC';
  isIndAsApplicable: boolean;
  isNbfc: boolean;
  isSmallCompany: boolean;
  paidUpCapitalAndReservesMinor: number;
  totalBorrowingsMinor: number;
  turnoverMinor: number;
}

export interface CaroClauseAssessmentSummary {
  id: string;
  entityId: string;
  clauseNumber: string;
  title: string;
  status: 'COMPLIANT' | 'EXCEPTION' | 'NOT_APPLICABLE';
  remarks: string;
  updatedAt: string;
}

export interface Ifrs18ConfigSummary {
  id: string;
  entityId: string;
  earlyApplication: boolean;
  transitionNotes: string;
  updatedAt: string;
}

export type SourceDocumentStatusCode =
  | 'UPLOADED'
  | 'EXTRACTED'
  | 'VERIFIED'
  | 'POSTED';

export interface SourceDocumentSummary {
  id: string;
  entityId: string;
  documentType: string;
  labMode: string;
  documentNumber: string;
  counterparty: string;
  documentDate: string;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  extractionVerified: boolean;
  status: SourceDocumentStatusCode;
  postedVoucherId: string | null;
  createdAt: string;
}

export interface AuditEngagementSummary {
  id: string;
  entityId: string;
  title: string;
  scopeSummary: string;
  materialityBenchmark: 'REVENUE' | 'TOTAL_ASSETS' | 'PROFIT_BEFORE_TAX' | 'EQUITY';
  benchmarkAmountMinor: number;
  overallMaterialityMinor: number;
  performanceMaterialityMinor: number;
  clearlyTrivialMinor: number;
  status: 'PLANNING' | 'FIELDWORK' | 'REVIEW' | 'COMPLETED';
  createdAt: string;
}

export interface AuditLogVerificationSummary {
  isValid: boolean;
  checkedCount: number;
  legacyUnchainedCount: number;
  brokenAtLogId: string | null;
  reason: string | null;
}

export interface TaxRuleSummary {
  id: string;
  jurisdiction: string;
  taxCategory: string;
  ruleCode: string;
  title: string;
  versionNumber: number;
  rateBps: number;
  thresholdMinor: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  isActive: boolean;
}

export interface TaxTransactionSummary {
  id: string;
  entityId: string;
  taxCategory: string;
  ruleCode: string;
  counterpartyName: string;
  counterpartyTaxId: string;
  transactionDate: string;
  taxableAmountMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  itcEligible: boolean;
  withholdingMinor: number;
  totalTaxMinor: number;
}

export interface GstReconciliationEntrySummary {
  id: string;
  entityId: string;
  invoiceNumber: string;
  supplierGstin: string;
  booksTaxMinor: number;
  portalTaxMinor: number;
  varianceMinor: number;
  matchStatus: string;
  createdAt: string;
}

export interface IncomeTaxComputationSummary {
  id: string;
  entityId: string;
  financialYearLabel: string;
  accountingProfitMinor: number;
  taxableIncomeMinor: number;
  currentTaxMinor: number;
  deferredTaxAssetMinor: number;
  deferredTaxLiabilityMinor: number;
  effectiveTaxRateBps: number;
  createdAt: string;
}

export interface BudgetPlanSummary {
  id: string;
  entityId: string;
  title: string;
  financialYearLabel: string;
  accountCode: string;
  accountName: string;
  isRevenueLine: boolean;
  budgetAmountMinor: number;
  actualAmountMinor: number;
  varianceMinor: number;
  variancePct: number;
  status: string;
  formula: string;
}

export interface CapitalBudgetProjectSummary {
  id: string;
  entityId: string;
  projectName: string;
  discountRateBps: number;
  initialOutlayMinor: number;
  cashFlowsMinor: number[];
  npvMinor: number;
  irrBps: number;
  paybackPeriods: number;
  createdAt: string;
}

export interface BusinessPartySummary {
  id: string;
  entityId: string;
  partyType: 'CUSTOMER' | 'VENDOR';
  name: string;
  taxId: string;
  creditLimitMinor: number;
  outstandingMinor: number;
}

export interface WarehouseSummary {
  id: string;
  entityId: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface InventoryItemSummary {
  id: string;
  entityId: string;
  warehouseId: string;
  sku: string;
  name: string;
  valuationMethod: 'FIFO' | 'WEIGHTED_AVERAGE';
  qtyOnHand: number;
  totalValueMinor: number;
}

export interface BusinessOrderSummary {
  id: string;
  entityId: string;
  partyId: string;
  orderKind: 'SALES_ORDER' | 'PURCHASE_ORDER' | 'SALES_BILL' | 'PURCHASE_BILL';
  orderNumber: string;
  orderDate: string;
  totalMinor: number;
  paidMinor: number;
  status: 'OPEN' | 'BILLED' | 'SETTLED';
  linkedVoucherId: string | null;
}

export interface TreasuryAccountSummary {
  id: string;
  entityId: string;
  accountKind: 'CASH' | 'BANK';
  accountName: string;
  bankName: string;
  balanceMinor: number;
}

export interface FixedAssetSummary {
  id: string;
  entityId: string;
  assetCode: string;
  name: string;
  acquisitionDate: string;
  costMinor: number;
  accumulatedDepMinor: number;
  usefulLifeMonths: number;
  linkedVoucherId: string | null;
}

export interface PayrollRunSummary {
  id: string;
  entityId: string;
  periodLabel: string;
  employeeCount: number;
  grossPayMinor: number;
  deductionsMinor: number;
  netPayMinor: number;
  linkedVoucherId: string | null;
}

export interface ResponsibilityCentreSummary {
  id: string;
  entityId: string;
  centreType: 'COST_CENTRE' | 'PROFIT_CENTRE';
  code: string;
  name: string;
  budgetMinor: number;
  actualMinor: number;
}

export interface LearningCourseSummary {
  id: string;
  courseCode: string;
  track: string;
  title: string;
  description: string;
  licenseAttribution: string;
  subjectsJson: unknown;
}

export interface LearningQuestionSummary {
  id: string;
  questionKey: string;
  courseCode: string;
  track: string;
  questionType: 'MCQ' | 'NUMERICAL' | 'CASE_STUDY';
  topicTag: string;
  prompt: string;
  options: string[];
  explanation: string;
  linkedSimulationPath: string;
}

export interface LearningProgressSummary {
  id: string;
  lessonKey: string;
  courseCode: string;
  completed: boolean;
  personalNotes: string;
  updatedAt: string;
}

export interface ExamAttemptSummary {
  id: string;
  courseCode: string;
  mode: 'PRACTICE' | 'MOCK_TEST' | 'REVISION';
  score: number;
  maxScore: number;
  percentage: number;
  weakAreas: string[];
  createdAt: string;
}

export interface FxRateSummary {
  id: string;
  organisationId: string;
  fromCurrency: string;
  toCurrency: string;
  effectiveDate: string;
  closingRate: number;
  averageRate: number;
}

export interface ConsolidationGroupSummary {
  id: string;
  organisationId: string;
  name: string;
  reportingCurrency: string;
  reportingFramework: string;
  locale: string;
  memberCount: number;
}

export interface IntercompanyTxSummary {
  id: string;
  groupId: string;
  fromEntityId: string;
  toEntityId: string;
  eliminationType: string;
  amountMinor: number;
  currency: string;
  eliminated: boolean;
  description: string;
}

export interface ApprovalRequestSummary {
  id: string;
  entityId: string;
  approvalType: 'VOUCHER_POST' | 'PERIOD_CLOSE' | 'REPORT_RELEASE' | 'TAX_FILING';
  referenceCode: string;
  summary: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedById: string;
  decidedById: string | null;
  decisionRemarks: string;
  createdAt: string;
}

export interface SecurityPostureSummary {
  status: 'READY' | 'DEGRADED';
  databaseConnected: boolean;
  encryptionConfigured: boolean;
  securityHeadersEnabled: boolean;
  rateLimitingEnabled: boolean;
  tamperEvidentAuditChain: boolean;
  timestamp: string;
}
