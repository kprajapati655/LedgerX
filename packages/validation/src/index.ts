import { z } from 'zod';

export const nonEmptyStringSchema = z.string().trim().min(1, 'Value is required');

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format');

export const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Currency code must be a 3-letter ISO 4217 code');

export const nonNegativeMinorUnitSchema = z
  .number()
  .int('Amount must be an integer in minor units')
  .min(0, 'Amount cannot be negative')
  .refine(Number.isSafeInteger, 'Amount exceeds safe integer precision');

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createOrganisationSchema = z.object({
  name: z.string().trim().min(2, 'Organisation name must be at least 2 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens')
    .min(2)
    .max(64),
});

export const accountingFrameworkSchema = z.enum(['IFRS', 'IND_AS', 'US_GAAP']);

export const createEntitySchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,24}$/, 'Code must be 2–24 alphanumeric, underscore, or hyphen characters'),
  name: z.string().trim().min(2, 'Entity name is required').max(120),
  legalName: z.string().trim().min(2, 'Legal name is required').max(180),
  accountingFramework: accountingFrameworkSchema,
  legalJurisdiction: z.string().trim().min(2, 'Legal jurisdiction is required').max(64),
  baseCurrency: currencyCodeSchema,
});

export const createBranchSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,24}$/, 'Branch code must be 2–24 alphanumeric, underscore, or hyphen characters'),
  name: z.string().trim().min(2, 'Branch name is required').max(120),
  isHeadOffice: z.boolean().default(false),
});

export const createFinancialYearSchema = z
  .object({
    label: z.string().trim().min(4, 'Label is required (e.g., FY 2026-27)').max(40),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export const accountTypeSchema = z.enum([
  'ASSET',
  'LIABILITY',
  'EQUITY',
  'INCOME',
  'EXPENSE',
]);

export const normalBalanceSchema = z.enum(['DEBIT', 'CREDIT']);
export const accountClassificationSchema = z.enum(['CURRENT', 'NON_CURRENT']);

export const voucherTypeSchema = z.enum([
  'SALES',
  'PURCHASE',
  'RECEIPT',
  'PAYMENT',
  'CONTRA',
  'JOURNAL',
  'DEBIT_NOTE',
  'CREDIT_NOTE',
  'CASH',
  'BANK',
  'ADJUSTMENT',
  'OPENING_BALANCE',
  'REVERSAL',
]);

export const createAccountSchema = z.object({
  parentId: z.string().min(1).nullable().optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9._-]{2,32}$/, 'Account code must be 2–32 alphanumeric/dot/dash characters'),
  name: z.string().trim().min(2, 'Account name is required').max(140),
  type: accountTypeSchema,
  classification: accountClassificationSchema.nullable().optional(),
  isGroup: z.boolean().default(false),
  openingBalanceMinor: nonNegativeMinorUnitSchema.default(0),
  openingBalanceSide: normalBalanceSchema.optional(),
});

export const voucherLineInputSchema = z
  .object({
    accountId: z.string().min(1, 'Account is required'),
    debitMinor: nonNegativeMinorUnitSchema,
    creditMinor: nonNegativeMinorUnitSchema,
    narration: z.string().trim().max(240).optional(),
  })
  .refine((line) => !(line.debitMinor > 0 && line.creditMinor > 0), {
    message: 'A line cannot have both debit and credit amounts',
  })
  .refine((line) => line.debitMinor > 0 || line.creditMinor > 0, {
    message: 'Line must have either a debit or credit amount greater than zero',
  });

export const createVoucherSchema = z
  .object({
    accountingPeriodId: z.string().min(1, 'Accounting period is required'),
    branchId: z.string().min(1).nullable().optional(),
    voucherType: voucherTypeSchema,
    entryDate: isoDateSchema,
    narration: z.string().trim().min(2, 'Narration is required').max(500),
    lines: z
      .array(voucherLineInputSchema)
      .min(2, 'A double-entry voucher requires at least 2 lines'),
  })
  .refine(
    (data) => {
      const totalDebit = data.lines.reduce((acc, l) => acc + l.debitMinor, 0);
      const totalCredit = data.lines.reduce((acc, l) => acc + l.creditMinor, 0);
      return totalDebit > 0 && totalDebit === totalCredit;
    },
    {
      message: 'TOTAL DEBIT must equal TOTAL CREDIT',
      path: ['lines'],
    },
  );

export const reverseVoucherSchema = z.object({
  entryDate: isoDateSchema,
  accountingPeriodId: z.string().min(1, 'Accounting period is required'),
  narration: z.string().trim().min(2).max(500).optional(),
});

export const adjustmentTypeSchema = z.enum([
  'DEPRECIATION',
  'AMORTISATION',
  'ACCRUAL',
  'PREPAYMENT',
  'PROVISION',
  'BAD_DEBTS',
  'ECL',
  'IMPAIRMENT',
  'INVENTORY',
  'DEFERRED_TAX',
  'CURRENT_TAX',
  'FOREIGN_EXCHANGE',
  'LEASE',
  'EMPLOYEE_BENEFITS',
  'FAIR_VALUE',
]);

export const depreciationMethodSchema = z.enum([
  'STRAIGHT_LINE',
  'WRITTEN_DOWN_VALUE',
]);

export const createAdjustmentScheduleSchema = z.object({
  name: z.string().trim().min(2, 'Schedule name is required').max(140),
  adjustmentType: adjustmentTypeSchema,
  method: depreciationMethodSchema.nullable().optional(),
  standardReference: z.string().trim().max(80).nullable().optional(),
  debitAccountId: z.string().min(1, 'Debit account is required'),
  creditAccountId: z.string().min(1, 'Credit account is required'),
  totalAmountMinor: nonNegativeMinorUnitSchema.refine(
    (v) => v > 0,
    'Total amount must be greater than zero',
  ),
  residualValueMinor: nonNegativeMinorUnitSchema.default(0),
  usefulLifePeriods: z.number().int().min(1).max(600),
  annualRateBps: z.number().int().min(1).max(10_000).nullable().optional(),
});

export const runAdjustmentSchema = z.object({
  accountingPeriodId: z.string().min(1, 'Accounting period is required'),
  entryDate: isoDateSchema,
  overrideAmountMinor: nonNegativeMinorUnitSchema.optional(),
});

export const upsertAccountMappingSchema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  lineCategory: z.string().trim().min(2).max(80),
  noteNumber: z.string().trim().max(24).nullable().optional(),
  displayOrder: z.number().int().min(0).max(10000).default(0),
});

export const upsertDisclosureNoteSchema = z.object({
  noteKey: z.string().trim().min(2).max(64),
  title: z.string().trim().min(2).max(160),
  content: z.string().trim().min(1).max(10000),
});

export const standardBodySchema = z.enum([
  'IFRS',
  'IAS',
  'IFRIC',
  'SIC',
  'IFRS_SME',
  'IND_AS',
  'COMPANIES_ACT_2013',
  'MCA_NOTIFICATION',
  'SCHEDULE_III',
  'US_GAAP',
  'FASB_ASC',
  'SEC',
]);

export const sourceVerificationStatusSchema = z.enum([
  'IDENTIFIED',
  'PENDING_VERIFICATION',
  'VERIFIED',
  'SUPERSEDED',
]);

export const createStandardSchema = z.object({
  identifier: z.string().trim().min(2).max(40),
  officialTitle: z.string().trim().min(3).max(200),
  framework: accountingFrameworkSchema,
  body: standardBodySchema,
  topic: z.string().trim().min(2).max(100),
  currentVersion: z.string().trim().min(1).max(32),
  effectiveDate: isoDateSchema,
  paragraphReference: z.string().trim().min(2).max(120),
  publisher: z.string().trim().min(2).max(160),
  documentTitle: z.string().trim().min(2).max(200),
  sourceUrl: z.string().url().nullable().optional(),
  sourceVerificationStatus: sourceVerificationStatusSchema.default('IDENTIFIED'),
  treatmentExplanation: z.string().trim().min(5).max(4000),
});

export const verifyStandardSchema = z.object({
  sourceVerificationStatus: sourceVerificationStatusSchema,
});

export const createAccountingPolicySchema = z.object({
  standardId: z.string().min(1, 'Standard is required'),
  policyTitle: z.string().trim().min(2).max(160),
  policyText: z.string().trim().min(5).max(6000),
  effectiveDate: isoDateSchema,
});

export const scheduleIIIDivisionSchema = z.enum([
  'DIVISION_I',
  'DIVISION_II',
  'DIVISION_III',
]);

export const companyTypeSchema = z.enum([
  'PUBLIC',
  'PRIVATE',
  'OPC',
  'SECTION_8',
  'BANKING',
  'INSURANCE',
  'NBFC',
]);

export const upsertComplianceProfileSchema = z.object({
  division: scheduleIIIDivisionSchema,
  amendmentVersion: z.string().trim().min(2).max(40).default('MCA-2021'),
  companyType: companyTypeSchema,
  isIndAsApplicable: z.boolean(),
  isNbfc: z.boolean(),
  isSmallCompany: z.boolean(),
  paidUpCapitalAndReservesMinor: nonNegativeMinorUnitSchema,
  totalBorrowingsMinor: nonNegativeMinorUnitSchema,
  turnoverMinor: nonNegativeMinorUnitSchema,
});

export const upsertCaroClauseSchema = z.object({
  clauseNumber: z.string().trim().min(2).max(20),
  title: z.string().trim().min(2).max(160),
  status: z.enum(['COMPLIANT', 'EXCEPTION', 'NOT_APPLICABLE']),
  remarks: z.string().trim().max(4000).default(''),
});

export const ifrs18CategorySchema = z.enum([
  'OPERATING',
  'INVESTING',
  'FINANCING',
  'INCOME_TAXES',
  'DISCONTINUED_OPERATIONS',
]);

export const ifrs18ComparableSubtotalSchema = z.enum([
  'OPERATING_PROFIT',
  'PROFIT_BEFORE_FINANCING_AND_TAX',
  'PROFIT_FOR_THE_YEAR',
]);

export const upsertIfrs18ConfigSchema = z.object({
  earlyApplication: z.boolean(),
  transitionNotes: z.string().trim().max(4000).default(''),
});

export const upsertIfrs18ClassificationSchema = z.object({
  accountId: z.string().min(1),
  category: ifrs18CategorySchema,
  disaggregationGroup: z.string().trim().max(120).nullable().optional(),
});

export const createIfrs18MpmSchema = z.object({
  name: z.string().trim().min(2).max(120),
  comparableSubtotal: ifrs18ComparableSubtotalSchema,
  adjustments: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(160),
        amountMinor: z.number().int().refine(Number.isSafeInteger),
        taxEffectMinor: z.number().int().refine(Number.isSafeInteger).default(0),
        nciEffectMinor: z.number().int().refine(Number.isSafeInteger).default(0),
      }),
    )
    .min(1, 'At least one reconciling adjustment is required'),
});

export const sourceDocumentTypeSchema = z.enum([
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
]);

export const voucherLabModeSchema = z.enum([
  'GUIDED',
  'PRACTICE',
  'EXAMINATION',
  'PROFESSIONAL',
  'CASE_STUDY',
]);

export const createSourceDocumentSchema = z.object({
  documentType: sourceDocumentTypeSchema,
  labMode: voucherLabModeSchema.default('GUIDED'),
  documentNumber: z.string().trim().min(2).max(64),
  counterparty: z.string().trim().min(2).max(160),
  documentDate: isoDateSchema,
  currency: currencyCodeSchema,
  subtotalMinor: nonNegativeMinorUnitSchema,
  taxMinor: nonNegativeMinorUnitSchema.default(0),
});

export const verifyExtractionSchema = z.object({
  subtotalMinor: nonNegativeMinorUnitSchema,
  taxMinor: nonNegativeMinorUnitSchema,
  documentNumber: z.string().trim().min(2).max(64),
  counterparty: z.string().trim().min(2).max(160),
});

export const postSourceDocumentSchema = createVoucherSchema;

export const materialityBenchmarkSchema = z.enum([
  'REVENUE',
  'TOTAL_ASSETS',
  'PROFIT_BEFORE_TAX',
  'EQUITY',
]);

export const riskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

export const createAuditEngagementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  scopeSummary: z.string().trim().min(5).max(4000),
  financialYearId: z.string().min(1).optional(),
  materialityBenchmark: materialityBenchmarkSchema,
  benchmarkAmountMinor: nonNegativeMinorUnitSchema,
  percentageBps: z.number().int().min(10).max(2000).optional(),
});

export const createAuditRiskSchema = z.object({
  engagementId: z.string().min(1),
  area: z.string().trim().min(2).max(160),
  assertion: z.string().trim().min(2).max(120),
  controlDesignEffective: z.boolean().default(true),
  internalControlNotes: z.string().trim().max(2000).default(''),
  inherentRisk: riskLevelSchema,
  controlRisk: riskLevelSchema,
});

export const createAuditProgrammeItemSchema = z.object({
  engagementId: z.string().min(1),
  procedureType: z.enum([
    'CONTROL_TEST',
    'SUBSTANTIVE',
    'VOUCHING',
    'VERIFICATION',
  ]),
  area: z.string().trim().min(2).max(160),
  procedureText: z.string().trim().min(4).max(2000),
  samplingMethod: z.enum(['MONETARY_UNIT', 'STRATIFIED', 'RANDOM']).default('RANDOM'),
  populationCount: z.number().int().min(0).default(0),
  populationValueMinor: nonNegativeMinorUnitSchema.default(0),
  riskLevel: riskLevelSchema.default('MEDIUM'),
});

export const updateAuditProgrammeItemSchema = z.object({
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'EXCEPTION']),
  conclusion: z.string().trim().max(2000).default(''),
});

export const createAuditWorkingPaperSchema = z.object({
  engagementId: z.string().min(1),
  programmeItemId: z.string().min(1).optional(),
  refCode: z.string().trim().min(2).max(32),
  title: z.string().trim().min(3).max(160),
  evidenceSummary: z.string().trim().min(4).max(4000),
  linkedVoucherId: z.string().min(1).optional(),
});

export const createAuditObservationSchema = z.object({
  engagementId: z.string().min(1),
  area: z.string().trim().min(2).max(160),
  severity: riskLevelSchema,
  exceptionAmountMinor: nonNegativeMinorUnitSchema.default(0),
  observationText: z.string().trim().min(4).max(4000),
});

export const respondAuditObservationSchema = z.object({
  managementResponse: z.string().trim().min(3).max(4000),
  status: z.enum(['OPEN', 'RESPONDED', 'RESOLVED', 'WAIVED']).default('RESPONDED'),
});

export const createAuditReportSchema = z.object({
  engagementId: z.string().min(1),
  pervasive: z.boolean().default(false),
  scopeLimitation: z.boolean().default(false),
  basisForOpinion: z.string().trim().min(5).max(4000),
  keyAuditMatters: z.string().trim().max(4000).default(''),
});

export const taxCategorySchema = z.enum([
  'GST',
  'TDS',
  'TCS',
  'INCOME_TAX',
  'DEFERRED_TAX',
  'VAT',
  'SALES_TAX',
  'CORPORATE_TAX',
  'WITHHOLDING_TAX',
]);

export const createTaxRuleSchema = z.object({
  jurisdiction: z.string().trim().min(2).max(10).transform((s) => s.toUpperCase()),
  taxCategory: taxCategorySchema,
  ruleCode: z.string().trim().min(2).max(48).transform((s) => s.toUpperCase()),
  title: z.string().trim().min(3).max(160),
  rateBps: z.number().int().min(0).max(10000),
  thresholdMinor: nonNegativeMinorUnitSchema.default(0),
  effectiveFrom: isoDateSchema,
  effectiveTo: isoDateSchema.nullable().optional(),
});

export const createTaxTransactionSchema = z.object({
  ruleCode: z.string().trim().min(2).max(48),
  jurisdiction: z.string().trim().min(2).max(10).default('IN'),
  transactionDate: isoDateSchema,
  counterpartyName: z.string().trim().min(2).max(160),
  counterpartyTaxId: z.string().trim().max(32).default(''),
  taxableAmountMinor: nonNegativeMinorUnitSchema,
  supplierStateCode: z.string().trim().min(2).max(10).default('MH'),
  recipientStateCode: z.string().trim().min(2).max(10).default('MH'),
  itcEligible: z.boolean().default(true),
});

export const createGstReconciliationSchema = z.object({
  invoiceNumber: z.string().trim().min(1).max(64),
  supplierGstin: z.string().trim().min(2).max(32),
  booksTaxMinor: nonNegativeMinorUnitSchema,
  portalTaxMinor: nonNegativeMinorUnitSchema,
});

export const createIncomeTaxComputationSchema = z.object({
  financialYearLabel: z.string().trim().min(2).max(32),
  accountingProfitMinor: z.number().int().refine(Number.isSafeInteger),
  permanentDiffMinor: z.number().int().refine(Number.isSafeInteger).default(0),
  temporaryDiffMinor: z.number().int().refine(Number.isSafeInteger).default(0),
  taxRateBps: z.number().int().min(0).max(10000).default(2517),
});

export const createBudgetPlanSchema = z.object({
  title: z.string().trim().min(2).max(160),
  financialYearLabel: z.string().trim().min(2).max(32),
  accountCode: z.string().trim().min(1).max(32),
  accountName: z.string().trim().min(2).max(160),
  isRevenueLine: z.boolean().default(false),
  budgetAmountMinor: nonNegativeMinorUnitSchema,
  actualAmountMinor: nonNegativeMinorUnitSchema.default(0),
});

export const forecastRequestSchema = z.object({
  baseAmountMinor: nonNegativeMinorUnitSchema,
  growthRateBps: z.number().int().min(-5000).max(10000),
  horizonPeriods: z.number().int().min(1).max(12),
});

export const costingRequestSchema = z.object({
  unitsProduced: z.number().int().min(1),
  unitsSold: z.number().int().min(0),
  sellingPricePerUnitMinor: nonNegativeMinorUnitSchema,
  variableCostPerUnitMinor: nonNegativeMinorUnitSchema,
  fixedOverheadMinor: nonNegativeMinorUnitSchema,
  standardQtyPerUnit: z.number().min(0).default(1),
  actualQtyUsed: z.number().min(0).default(1),
  standardMaterialPriceMinor: nonNegativeMinorUnitSchema.default(0),
  actualMaterialPriceMinor: nonNegativeMinorUnitSchema.default(0),
  standardHoursPerUnit: z.number().min(0).default(1),
  actualHoursWorked: z.number().min(0).default(1),
  standardLaborRateMinor: nonNegativeMinorUnitSchema.default(0),
  actualLaborRateMinor: nonNegativeMinorUnitSchema.default(0),
  targetProfitMinor: nonNegativeMinorUnitSchema.default(0),
});

export const createCapitalProjectSchema = z.object({
  projectName: z.string().trim().min(2).max(160),
  discountRateBps: z.number().int().min(0).max(5000),
  initialOutlayMinor: nonNegativeMinorUnitSchema,
  cashFlowsMinor: z.array(z.number().int().refine(Number.isSafeInteger)).min(1),
});

export const createBusinessPartySchema = z.object({
  partyType: z.enum(['CUSTOMER', 'VENDOR']),
  name: z.string().trim().min(2).max(160),
  taxId: z.string().trim().max(32).default(''),
  creditLimitMinor: nonNegativeMinorUnitSchema.default(0),
});

export const createWarehouseSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(160),
});

export const createInventoryItemSchema = z.object({
  warehouseId: z.string().min(1),
  sku: z.string().trim().min(2).max(48),
  name: z.string().trim().min(2).max(160),
  valuationMethod: z.enum(['FIFO', 'WEIGHTED_AVERAGE']).default('FIFO'),
  qtyOnHand: z.number().int().min(0).default(0),
  unitCostMinor: nonNegativeMinorUnitSchema.default(0),
});

export const createBusinessOrderSchema = z.object({
  partyId: z.string().min(1),
  orderKind: z.enum(['SALES_ORDER', 'PURCHASE_ORDER', 'SALES_BILL', 'PURCHASE_BILL']),
  orderNumber: z.string().trim().min(2).max(48),
  orderDate: isoDateSchema,
  totalMinor: nonNegativeMinorUnitSchema,
  postToAccounting: z.boolean().default(true),
});

export const settleBusinessOrderSchema = z.object({
  amountMinor: nonNegativeMinorUnitSchema,
  treasuryAccountId: z.string().min(1).optional(),
});

export const createTreasuryAccountSchema = z.object({
  accountKind: z.enum(['CASH', 'BANK']),
  accountName: z.string().trim().min(2).max(160),
  bankName: z.string().trim().max(160).default(''),
  openingBalanceMinor: nonNegativeMinorUnitSchema.default(0),
});

export const createFixedAssetSchema = z.object({
  assetCode: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(160),
  acquisitionDate: isoDateSchema,
  costMinor: nonNegativeMinorUnitSchema,
  usefulLifeMonths: z.number().int().min(1).max(600).default(60),
});

export const createPayrollRunSchema = z.object({
  periodLabel: z.string().trim().min(2).max(64),
  employeeCount: z.number().int().min(1),
  grossPayMinor: nonNegativeMinorUnitSchema,
  deductionsMinor: nonNegativeMinorUnitSchema.default(0),
});

export const createResponsibilityCentreSchema = z.object({
  centreType: z.enum(['COST_CENTRE', 'PROFIT_CENTRE']),
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(160),
  budgetMinor: nonNegativeMinorUnitSchema.default(0),
  actualMinor: nonNegativeMinorUnitSchema.default(0),
});

export const upsertLearningProgressSchema = z.object({
  courseCode: z.string().trim().min(2).max(64),
  lessonKey: z.string().trim().min(2).max(64),
  completed: z.boolean(),
  personalNotes: z.string().trim().max(4000).default(''),
});

export const submitExamAttemptSchema = z.object({
  courseCode: z.string().trim().min(2).max(64).default('ALL'),
  mode: z.enum(['PRACTICE', 'MOCK_TEST', 'REVISION']).default('MOCK_TEST'),
  answers: z
    .array(
      z.object({
        questionKey: z.string().min(1),
        answer: z.string().max(200),
      }),
    )
    .min(1),
});

export const createFxRateSchema = z.object({
  fromCurrency: currencyCodeSchema,
  toCurrency: currencyCodeSchema,
  effectiveDate: isoDateSchema,
  closingRate: z.number().positive(),
  averageRate: z.number().positive(),
});

export const createConsolidationGroupSchema = z.object({
  name: z.string().trim().min(2).max(160),
  reportingCurrency: currencyCodeSchema,
  reportingFramework: z.string().trim().min(2).max(32).default('IFRS'),
  locale: z.enum(['en-IN', 'en-US', 'en-GB', 'hi-IN', 'de-DE', 'ja-JP']).default('en-IN'),
});

export const addConsolidationMemberSchema = z.object({
  entityId: z.string().min(1),
  ownershipPctBps: z.number().int().min(100).max(10000).default(10000),
  consolidationMethod: z.enum(['FULL', 'EQUITY', 'PROPORTIONATE']).default('FULL'),
});

export const createIntercompanySchema = z.object({
  fromEntityId: z.string().min(1),
  toEntityId: z.string().min(1),
  eliminationType: z.enum([
    'INTERCOMPANY_REVENUE_EXPENSE',
    'INTERCOMPANY_RECEIVABLE_PAYABLE',
    'INTERCOMPANY_DIVIDEND',
    'UNREALIZED_INVENTORY_PROFIT',
  ]),
  amountMinor: nonNegativeMinorUnitSchema,
  currency: currencyCodeSchema,
  eliminated: z.boolean().default(true),
  description: z.string().trim().min(2).max(240),
});

export const createApprovalSchema = z.object({
  approvalType: z.enum([
    'VOUCHER_POST',
    'PERIOD_CLOSE',
    'REPORT_RELEASE',
    'TAX_FILING',
  ]),
  referenceCode: z.string().trim().min(2).max(64),
  summary: z.string().trim().min(4).max(500),
});

export const decideApprovalSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  decisionRemarks: z.string().trim().max(500).default(''),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrganisationInput = z.infer<typeof createOrganisationSchema>;
export type CreateEntityInput = z.infer<typeof createEntitySchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreateFinancialYearInput = z.infer<typeof createFinancialYearSchema>;
export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type CreateVoucherInput = z.infer<typeof createVoucherSchema>;
export type ReverseVoucherInput = z.infer<typeof reverseVoucherSchema>;
export type CreateAdjustmentScheduleInput = z.infer<
  typeof createAdjustmentScheduleSchema
>;
export type RunAdjustmentInput = z.infer<typeof runAdjustmentSchema>;
export type UpsertAccountMappingInput = z.infer<
  typeof upsertAccountMappingSchema
>;
export type UpsertDisclosureNoteInput = z.infer<
  typeof upsertDisclosureNoteSchema
>;
export type CreateStandardInput = z.infer<typeof createStandardSchema>;
export type VerifyStandardInput = z.infer<typeof verifyStandardSchema>;
export type CreateAccountingPolicyInput = z.infer<
  typeof createAccountingPolicySchema
>;
export type UpsertComplianceProfileInput = z.infer<
  typeof upsertComplianceProfileSchema
>;
export type UpsertCaroClauseInput = z.infer<typeof upsertCaroClauseSchema>;
export type UpsertIfrs18ConfigInput = z.infer<typeof upsertIfrs18ConfigSchema>;
export type UpsertIfrs18ClassificationInput = z.infer<
  typeof upsertIfrs18ClassificationSchema
>;
export type CreateIfrs18MpmInput = z.infer<typeof createIfrs18MpmSchema>;
export type CreateSourceDocumentInput = z.infer<typeof createSourceDocumentSchema>;
export type VerifyExtractionInput = z.infer<typeof verifyExtractionSchema>;
export type PostSourceDocumentInput = z.infer<typeof postSourceDocumentSchema>;
export type CreateAuditEngagementInput = z.infer<
  typeof createAuditEngagementSchema
>;
export type CreateAuditRiskInput = z.infer<typeof createAuditRiskSchema>;
export type CreateAuditProgrammeItemInput = z.infer<
  typeof createAuditProgrammeItemSchema
>;
export type UpdateAuditProgrammeItemInput = z.infer<
  typeof updateAuditProgrammeItemSchema
>;
export type CreateAuditWorkingPaperInput = z.infer<
  typeof createAuditWorkingPaperSchema
>;
export type CreateAuditObservationInput = z.infer<
  typeof createAuditObservationSchema
>;
export type RespondAuditObservationInput = z.infer<
  typeof respondAuditObservationSchema
>;
export type CreateAuditReportInput = z.infer<typeof createAuditReportSchema>;
export type CreateTaxRuleInput = z.infer<typeof createTaxRuleSchema>;
export type CreateTaxTransactionInput = z.infer<
  typeof createTaxTransactionSchema
>;
export type CreateGstReconciliationInput = z.infer<
  typeof createGstReconciliationSchema
>;
export type CreateIncomeTaxComputationInput = z.infer<
  typeof createIncomeTaxComputationSchema
>;
export type CreateBudgetPlanInput = z.infer<typeof createBudgetPlanSchema>;
export type ForecastRequestInput = z.infer<typeof forecastRequestSchema>;
export type CostingRequestInput = z.infer<typeof costingRequestSchema>;
export type CreateCapitalProjectInput = z.infer<
  typeof createCapitalProjectSchema
>;
export type CreateBusinessPartyInput = z.infer<
  typeof createBusinessPartySchema
>;
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type CreateInventoryItemInput = z.infer<
  typeof createInventoryItemSchema
>;
export type CreateBusinessOrderInput = z.infer<
  typeof createBusinessOrderSchema
>;
export type SettleBusinessOrderInput = z.infer<
  typeof settleBusinessOrderSchema
>;
export type CreateTreasuryAccountInput = z.infer<
  typeof createTreasuryAccountSchema
>;
export type CreateFixedAssetInput = z.infer<typeof createFixedAssetSchema>;
export type CreatePayrollRunInput = z.infer<typeof createPayrollRunSchema>;
export type CreateResponsibilityCentreInput = z.infer<
  typeof createResponsibilityCentreSchema
>;
export type UpsertLearningProgressInput = z.infer<
  typeof upsertLearningProgressSchema
>;
export type SubmitExamAttemptInput = z.infer<typeof submitExamAttemptSchema>;
export type CreateFxRateInput = z.infer<typeof createFxRateSchema>;
export type CreateConsolidationGroupInput = z.infer<
  typeof createConsolidationGroupSchema
>;
export type AddConsolidationMemberInput = z.infer<
  typeof addConsolidationMemberSchema
>;
export type CreateIntercompanyInput = z.infer<typeof createIntercompanySchema>;
export type CreateApprovalInput = z.infer<typeof createApprovalSchema>;
export type DecideApprovalInput = z.infer<typeof decideApprovalSchema>;

export { z };
