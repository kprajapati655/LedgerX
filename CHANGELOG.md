# Changelog

All notable changes to Arthos will be documented in this file.

## [1.0.1] - 2026-12-01 (Rebrand to Arthos)

### Changed
- Rebranded all user-facing UI titles, sidebar/navbar branding (`AR` / `Arthos`), login/register headings, API Swagger & health metadata (`Arthos API`, `arthos-api`), and user-facing documentation from `LedgerX` to `Arthos` while preserving internal `@ledgerx/*` workspace package names.

## [1.0.0] - 2026-12-01 (Milestone 17 — Phase 19: Production Security & Deployment)

### Added
- **Security Hardening & Encryption (`apps/api`):**
  - Implemented AES-256-GCM authenticated encryption utility (`encryption.util.ts`), HTTP security headers (`security-headers.middleware.ts`), API rate limiter (`rate-limiter.middleware.ts`), graceful shutdown hooks, and `/api/health/readiness` + `/api/health/security-posture` endpoints.
- **Governance Approvals (`apps/api` & `apps/web`):**
  - Added `ApprovalRequest` (`add_phase19_approvals_security`), `ApprovalsModule` (`/approvals`), and Governance Approvals + Production Security Posture panels in `AdministrationPage`.
- **Production Deployment, Backups & Recovery (`infrastructure/` & `scripts/`):**
  - Added multi-stage `Dockerfile.api`, `Dockerfile.web`, `nginx.web.conf`, `docker-compose.prod.yml`, `.env.production.example`, `backup-db.ps1`, `backup-db.sh`, `restore-db.sh`, and `DEPLOYMENT_AND_RECOVERY.md`.

## [0.16.0] - 2026-12-01 (Milestone 16 — Phase 18)

### Added
- **Pure Consolidation, FX & Localization Engine (`@ledgerx/reporting-core`):**
  - Implemented `translateAmountMinor`, `buildConsolidatedGroupReport` (FX closing/average translation, FCTR, NCI, intercompany eliminations), `formatLocalizedDate`, and `GLOBAL_LOCALE_LABELS` across `en-IN`, `en-US`, `en-GB`, `hi-IN`, `de-DE`, and `ja-JP`.
- **Database Schema & API (`apps/api`):**
  - Added `FxRate`, `ConsolidationGroup`, `ConsolidationMember`, and `IntercompanyTransaction` (`add_phase18_multi_entity_consolidation`) and implemented `ConsolidationModule` (`/organisations/:organisationId/consolidation/*`).
- **Global & Consolidation UI (`apps/web`):**
  - Built `ConsolidationPage` (`/modules/consolidation`) with Groups/Entities, FX Rates, Intercompany Eliminations, Consolidated Group Report, and live Multi-Language/Localized Date Formatting.

## [0.15.0] - 2026-12-01 (Milestone 15 — Phase 17)

### Added
- **Pure Commerce Learning Academy Engine (`@ledgerx/accounting-core`):**
  - Implemented `STARTER_ACADEMY_COURSES`, `STARTER_ACADEMY_QUESTIONS`, and `evaluateAcademySubmission` across all 8 tracks (`CA`, `ACCA`, `CMA_INDIA`, `US_CMA`, `CPA`, `B_COM`, `M_COM`, `PROFESSIONAL_FINANCE`), with original LedgerX CC-BY-4.0 curriculum attribution and simulation deep-links.
- **Database Schema & API (`apps/api`):**
  - Added `LearningCourse`, `LearningQuestion`, `LearningProgress`, and `ExamAttempt` (`add_phase17_learning_academy`) and implemented `LearningModule` (`/learning/*`).
- **Commerce Learning Academy UI (`apps/web`):**
  - Built `LearningAcademyPage` (`/modules/learning`) with Courses/Lessons/Simulations, Practice/Numerical/Mock Tests, and Progress/Revision/Performance tabs.

## [0.14.0] - 2026-12-01 (Milestone 14 — Phase 16)

### Added
- **Pure Business Operations & Stock Valuation Engine (`@ledgerx/accounting-core`):**
  - Implemented `computeStockValuation` (FIFO & Weighted Average), `computePartyAging` (0-30/31-60/61-90/90+ days), and `buildBusinessVoucherDraft` for Sale, Purchase, Receipt, Payment, Payroll, and Fixed Asset acquisitions.
- **Database Schema & API (`apps/api`):**
  - Added `BusinessParty`, `Warehouse`, `InventoryItem`, `BusinessOrder`, `TreasuryAccount`, `FixedAssetItem`, `PayrollRun`, and `ResponsibilityCentre` (`add_phase16_business_management`) and implemented `BusinessModule` (`/business/*`) with automatic Voucher/Ledger integration.
- **Business Management UI (`apps/web`):**
  - Built `BusinessManagementPage` (`/modules/business`) covering all 18 PART 16 modules across Customers/Vendors/AR/AP, Sales/Purchases/Orders/Billing, Inventory/Warehouses/Valuation, Cash/Bank/Fixed Assets/Payroll, and Cost/Profit Centres/Budgets.

## [0.13.0] - 2026-12-01 (Milestone 13 — Phase 15)

### Added
- **Pure Financial & Management Analysis Engine (`@ledgerx/reporting-core`):**
  - Implemented `computeRatioAnalysisSuite` (Working Capital, Current/Quick Ratios, Debt-to-Equity, Gross/Net Margin, EBITDA, EPS, ROE, ROA, ROCE), `computeBudgetVariance`, `computeGrowthForecast`, `computeCostingAndCvpAnalysis` (Marginal vs Absorption, Standard Costing Variances, Break-even/CVP), and `computeCapitalBudgeting` (NPV, IRR, Payback) — every calculation exposes its formula and source figures.
- **Database Schema & API (`apps/api`):**
  - Added `BudgetPlan` and `CapitalBudgetProject` (`add_phase15_financial_analysis`) and implemented `AnalysisModule` (`/analysis/ratios`, `/budgets`, `/forecast`, `/costing`, `/capital-budgeting`).
- **Financial & Management Analysis UI (`apps/web`):**
  - Built `FinancialAnalysisPage` (`/modules/analysis`) displaying formulas and source figures across Ratios/Returns, Budgeting/Forecasting/Variance, Cost Accounting/CVP, and Capital Budgeting (NPV & IRR).

## [0.12.0] - 2026-12-01 (Milestone 12 — Phase 14)

### Added
- **Pure Version-Controlled Tax Engine (`@ledgerx/accounting-core`):**
  - Implemented `STARTER_TAX_RULES`, `resolveTaxRuleVersion`, `computeGstBreakdown`, `evaluateGstReconciliationLine`, `computeWithholdingTax`, and `computeCurrentAndDeferredTax` covering India GST/CGST/SGST/IGST/ITC, TDS/TCS, Current/Deferred Tax, and international VAT/Sales Tax/Corporate Tax/Withholding Tax rules.
- **Database Schema & API (`apps/api`):**
  - Added `TaxRule`, `TaxTransaction`, `GstReconciliationEntry`, and `IncomeTaxComputation` (`add_phase14_taxation`) and implemented `TaxationModule` (`/taxation/rules`, `/transactions`, `/gst-reconciliation`, `/income-tax`).
- **Taxation UI (`apps/web`):**
  - Built `TaxationPage` (`/modules/taxation`) with tabs for Versioned Tax Rules, GST & ITC / TDS & TCS, GST ITC Reconciliation, and Current & Deferred Income Tax.

## [0.11.0] - 2026-12-01 (Milestone 11 — Phase 13)

### Added
- **Pure Audit & Assurance Engine (`@ledgerx/reporting-core`):**
  - Implemented `computeMateriality`, `evaluateRiskAssessment`, `computeSampleSize`, `evaluateAuditOpinion`, `computeAuditLogHash`, and `verifyAuditLogChain` (pure-TS SHA-256 tamper-evident hash-chain verification).
- **Database Schema & API (`apps/api`):**
  - Extended `AuditLog` with `sequenceNumber`, `previousHash`, `entryHash` and added `AuditEngagement`, `AuditRiskAssessment`, `AuditProgrammeItem`, `AuditWorkingPaper`, `AuditObservation`, and `AuditReport` (`add_phase13_audit_assurance`); implemented `AuditModule` (`/audit/*`) with tamper-evident log verification.
- **Audit & Assurance UI (`apps/web`):**
  - Built `AuditAssurancePage` (`/modules/audit`) covering Audit Planning & Materiality, Risk & Internal Controls, Audit Programme (Control Testing, Substantive Procedures, Sampling, Vouching, Verification), Working Papers & Evidence, Exceptions/Observations & Management Responses, Audit Reports, and Tamper-Evident Audit Log verification.

## [0.10.0] - 2026-12-01 (Milestone 10 — Phase 12)

### Added
- **Pure Voucher Lab Engine (`@ledgerx/accounting-core`):**
  - Implemented `STARTER_VOUCHER_LAB_SCENARIOS`, `buildExtractionDraft`, and `evaluateVoucherLabAttempt` across 12 source document types and 5 lab modes (`GUIDED`, `PRACTICE`, `EXAMINATION`, `PROFESSIONAL`, `CASE_STUDY`), enforcing `extractionVerified` before posting.
- **Database Schema & API (`apps/api`):**
  - Modeled and migrated `SourceDocument` (`add_phase12_voucher_lab`) and implemented `VoucherLabModule` (`/scenarios`, `/documents`, `/verify`, `/post`).
- **Voucher Lab UI (`apps/web`):**
  - Built `VoucherLabPage` (`/modules/voucher-lab`) with mode selector, scenario loader, extraction simulator, verification gate, and posting to Vouchers/General Ledger.

## [0.9.0] - 2026-12-01 (Milestone 9 — Phase 11)

### Added
- **Separate IFRS 18 Reporting Engine (`@ledgerx/reporting-core`):**
  - Implemented `buildIfrs18Statement` and `evaluateIfrs18Applicability` supporting Operating, Investing, Financing, Income Taxes, and Discontinued Operations categories, mandatory Operating Profit and Profit Before Financing & Income Taxes subtotals, 1 January 2027 effective date + early application tracking, and MPM reconciliations.
- **Database Schema & API (`apps/api`):**
  - Modeled and migrated `Ifrs18EntityConfig`, `Ifrs18AccountClassification`, and `Ifrs18Mpm` (`add_phase11_ifrs18`), and implemented `Ifrs18Module` (`/config`, `/classifications`, `/mpms`, `/statement`).
- **IFRS 18 Presentation UI (`apps/web`):**
  - Built `Ifrs18Page` (`/modules/ifrs18`) with IFRS 18 P&L, Category Classification, MPMs & Reconciliations, and Transition & 2027 Effective Date tabs.

## [0.8.0] - 2026-12-01 (Milestone 8 — Phase 10)

### Added
- **Pure Schedule III & CARO Engine (`@ledgerx/reporting-core`):**
  - Implemented `evaluateScheduleIIIAndCaroApplicability` and `buildScheduleIIIStatementPackage` supporting Division I (AS), Division II (Ind AS), and Division III (NBFC Ind AS) with comparative columns and statutory CARO 2020 exemptions/thresholds.
- **Database Schema & API (`apps/api`):**
  - Modeled and migrated `EntityComplianceProfile` and `CaroClauseAssessment` (`add_phase10_schedule_iii_caro`), and implemented `ScheduleIiiModule` (`/profile`, `/statements`, `/caro`).
- **Schedule III & CARO UI (`apps/web`):**
  - Built `ScheduleIIIPage` (`/modules/schedule-iii`) with Applicability & CARO Profile, Division-specific Balance Sheet & P&L (with comparative columns), and CARO 2020 Checklist tabs.

## [0.7.0] - 2026-12-01 (Milestone 7 — Phase 9)

### Added
- **Pure Standards Core (`@ledgerx/standards-core`):**
  - Implemented `STARTER_STANDARDS_CATALOG`, `searchStandards`, `compareFrameworksByTopic`, and `compareStandardVersions` with explicit separation of source identification (`IDENTIFIED`) vs verification (`VERIFIED`).
- **Database Schema & RBAC (`apps/api`):**
  - Modeled and migrated `OfficialSource`, `Standard`, `StandardVersion`, and `AccountingPolicy` (`add_phase9_standards_intelligence`), and seeded `standards:read`/`standards:manage` plus starter standards.
- **Standards & Policies API (`apps/api`):**
  - Implemented `StandardsModule` (`/api/standards`, `/compare`, `/verify`, and entity `/policies`) with `AuditLog` recording.
- **Standards Intelligence UI (`apps/web`):**
  - Built `StandardsIntelligencePage` (`/modules/standards`) with Catalogue/Search, Cross-Framework Comparison, Source Verification, and Entity Accounting Policies tabs.

## [0.6.0] - 2026-12-01 (Milestone 6 — Phase 8)

### Added
- **Cross-Statement Reconciliation Engine (`@ledgerx/reporting-core`):**
  - Implemented `runCrossStatementReconciliation` verifying 7 tie-outs (TB→BS, P&L→Equity, OCI→SoCE, Cash Flow→Cash, PPE Note→BS, Tax Expense→Disclosures, Equity Movements→SoCE), unmapped account detection, incomplete disclosure detection, and strict `isReadyForRelease` gating.
- **Database Schema & API (`apps/api`):**
  - Modeled and migrated `ReconciliationRun` (`add_phase8_reconciliation`) and implemented `ReconciliationModule` (`/live`, `/run`, `/history`) with `AuditLog` recording.
- **Frontend Reconciliation & Studio Gate (`apps/web`):**
  - Built `ReconciliationPage` (`/modules/reconciliation`) and integrated live release-readiness badge into `FinancialStatementStudioPage`.

## [0.5.0] - 2026-12-01 (Milestone 5 — Phase 7)

### Added
- **Pure Reporting Engine (`@ledgerx/reporting-core`):**
  - Implemented `buildFinancialStatementPackage` and `inferStatementCategory` generating Balance Sheet, Profit & Loss + OCI, Statement of Changes in Equity, Indirect Cash Flow Statement, and Notes to Accounts schedules with unit tests.
- **Database Schema & RBAC (`apps/api`):**
  - Modeled and migrated `AccountMapping` and `DisclosureNote` (`add_phase7_financial_statements`) and seeded `reporting:read` and `reporting:manage` permissions.
- **Financial Statements API (`apps/api`):**
  - Implemented `FinancialStatementsModule` (`/api/organisations/:organisationId/entities/:entityId/financial-statements/studio`, `mappings`, `notes`) backed by `TrialBalanceService`.
- **Financial Statement Studio UI (`apps/web`):**
  - Built tabbed `FinancialStatementStudioPage` (`/modules/financial-statements`) with right-aligned `tabular-nums` financial tables and account mapping / disclosure note editors.

## [0.4.0] - 2026-12-01 (Milestone 4 — Phase 6)

### Added
- **Pure Adjustment Engines (`@ledgerx/accounting-core`):**
  - Added `computeStraightLinePeriodAmount`, `computeWrittenDownValuePeriodAmount`, `computeProRataRecognition`, `computeProvisionDelta`, and `buildAdjustmentVoucherLines` with unit tests.
- **Database Schema & RBAC (`apps/api`):**
  - Modeled and migrated `AdjustmentSchedule` and `AdjustmentRun` (`add_phase6_adjustments`) and seeded `adjustment:read`, `adjustment:manage`, `adjustment:post` permissions.
- **Adjustments API (`apps/api`):**
  - Implemented `AdjustmentsModule` (`/api/organisations/:organisationId/entities/:entityId/adjustments`) supporting schedule creation, duplicate-period/period-lock guards, and transactional `ADJUSTMENT` voucher + `LedgerEntry` posting.
- **Adjustments UI (`apps/web`):**
  - Built `AdjustmentsPage` (`/modules/adjustments`) with schedule creation, method/standard metadata, and one-click period execution.

## [0.3.0] - 2026-11-29 (Milestone 3 — Phase 3)

### Added
- **Pure Accounting Core (`@ledgerx/accounting-core`):**
  - Added `computeLedgerMovements` (normal-balance-aware running balances), `computeTrialBalance` (closing debit/credit aggregation and equality invariant), and `buildReversalLines`, with unit tests.
- **Database Schema & RBAC (`apps/api`):**
  - Modeled and migrated `Account`, `Voucher`, `VoucherLine`, and `LedgerEntry` (`BigInt` minor units) and seeded Phase 3 permissions (`account:*`, `voucher:*`, `ledger:read`).
- **Accounting Core API (`apps/api`):**
  - Implemented `ChartOfAccountsModule` (hierarchical CoA + starter CoA seeding), `VouchersModule` (draft creation, transactional posting enforcing `OPEN` period + `TOTAL DEBIT === TOTAL CREDIT`, and controlled `REVERSAL` creation), `LedgerModule`, and `TrialBalanceModule`.
- **Accounting Core UI (`apps/web`):**
  - Built `ChartOfAccountsPage`, `VouchersPage` (multi-line composer with live balance indicator, post, and reverse actions), `GeneralLedgerPage`, and `TrialBalancePage` with right-aligned `tabular-nums` financial tables.

## [0.2.0] - 2026-11-29 (Milestone 2 — Phase 2)

### Added
- **PostgreSQL & Prisma ORM (`apps/api`):**
  - Modeled and migrated `User`, `Session`, `Role`, `Permission`, `RolePermission`, `Organisation`, `UserOrganisationRole`, `Entity`, `Branch`, `FinancialYear`, `AccountingPeriod`, and `AuditLog`.
  - Added `DatabaseModule` / `PrismaService` and idempotent RBAC seed (`OWNER`, `ADMIN`, `ACCOUNTANT`, `AUDITOR`, `VIEWER`).
- **Authentication, Sessions & RBAC (`apps/api`):**
  - Implemented `AuthModule` (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) with `crypto.scrypt` password hashing, JWT tokens, and revocable DB sessions.
  - Implemented `JwtAuthGuard`, `OrganisationRbacGuard`, `@RequirePermissions`, and `ZodValidationPipe`.
- **Organisations, Entities & Fiscal Periods (`apps/api`):**
  - Implemented `OrganisationsModule` and `EntitiesModule` with separate `accountingFramework`, `legalJurisdiction`, and `baseCurrency` per entity, 12-period financial year generation, period lock/unlock, and `AuditLog` recording.
- **Frontend Auth, Context Switcher & Administration (`apps/web`):**
  - Added `/login`, `/register`, `AuthProvider`, `TenantProvider`, live `TopBar` Organisation/Entity/Period selectors, `AdministrationPage`, and live `DashboardPage` readiness status.

## [0.1.0] - 2026-11-28 (Milestone 1 — Phase 0 & Phase 1)

### Added
- **Phase 0:**
  - Initialized `npm` workspaces monorepo (`apps/web`, `apps/api`, `packages/*`, `infrastructure/`, `documentation/`, `scripts/`).
  - Added master documentation suite (`README.md`, `ARCHITECTURE.md`, `PRODUCT_BLUEPRINT.md`, `DEVELOPMENT_ROADMAP.md`, `DATABASE_SCHEMA.md`, `ACCOUNTING_RULES.md`, `TESTING_STRATEGY.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`).
  - Established shared TypeScript configs (`packages/config`), shared types (`packages/shared`), and Zod validation primitives (`packages/validation`).
  - Scaffolded `apps/api` (NestJS + Swagger/OpenAPI + `/api/health`) and `apps/web` (Vite + React + TypeScript + Tailwind CSS).
  - Implemented `packages/accounting-core` foundation with double-entry types, exact minor-unit money helpers, and journal balance validation tests.
- **Phase 1:**
  - Created restrained enterprise design system in `packages/ui` (`Badge`, `Button`, `EmptyState`, `PageHeader`, `Panel`, `tokens.ts`) and Tailwind v4 theme tokens + `.num-tabular` typography in `apps/web/src/styles/index.css`.
  - Built desktop-first responsive `AppShell`, `Sidebar`, `TopBar`, and React Router ecosystem navigation (`apps/web/src/routes/`).
  - Built honest empty-state `DashboardPage` and `ModulePlaceholderPage` with zero fake metrics, verified by Vitest + React Testing Library.
