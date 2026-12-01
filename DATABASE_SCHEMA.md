# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2**, **Phase 3**, **Phase 6**, **Phase 7**, **Phase 8**, **Phase 9**, **Phase 10**, **Phase 11**, and **Phase 12**. Phases 13–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Migrations:** `init_phase2_identity_orgs`, `add_phase3_accounting_core`, `add_phase6_adjustments`, `add_phase7_financial_statements`, `add_phase8_reconciliation`, `add_phase9_standards_intelligence`, `add_phase10_schedule_iii_caro`, `add_phase11_ifrs18`, `add_phase12_voucher_lab` + RBAC & starter standards seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2–12 Tables

- **Phase 2 (Identity, RBAC & Tenancy):** `User`, `Session`, `Role`, `Permission`, `RolePermission`, `Organisation`, `UserOrganisationRole`, `Entity`, `Branch`, `FinancialYear`, `AccountingPeriod`, `AuditLog`
- **Phase 3 (Accounting Core):** `Account`, `Voucher`, `VoucherLine`, `LedgerEntry`
- **Phase 6 (Accounting Adjustments):** `AdjustmentSchedule`, `AdjustmentRun`
- **Phase 7 (Financial Statement Studio):** `AccountMapping`, `DisclosureNote`
- **Phase 8 (Cross-Statement Reconciliation):** `ReconciliationRun`
- **Phase 9 (Standards Intelligence):** `OfficialSource`, `Standard`, `StandardVersion`, `AccountingPolicy`
- **Phase 10 (Schedule III & CARO 2020):** `EntityComplianceProfile`, `CaroClauseAssessment`
- **Phase 11 (IFRS 18):** `Ifrs18EntityConfig`, `Ifrs18AccountClassification`, `Ifrs18Mpm`
- **Phase 12 (Source Document & Voucher Lab):** `SourceDocument` (`SourceDocumentType`, `VoucherLabMode`, `SourceDocumentStatus`, `extractionVerified`, `postedVoucherId`)

## Planned Core Entities for Phase 13+ (`MASTER_SPEC.md` PART 19)

- **Audit & Assurance (Phase 13 — Implemented):** `AuditLog` (extended with `sequenceNumber`, `previousHash`, `entryHash` tamper-evident hash chain), `AuditEngagement`, `AuditRiskAssessment`, `AuditProgrammeItem`, `AuditWorkingPaper`, `AuditObservation`, `AuditReport`
- **Compliance & Taxation (Phase 14 — Implemented):** `TaxRule` (version-controlled by jurisdiction & period), `TaxTransaction`, `GstReconciliationEntry`, `IncomeTaxComputation`
- **Financial & Management Analysis (Phase 15 — Implemented):** `BudgetPlan`, `CapitalBudgetProject`
- **Business Management (Phase 16 — Implemented):** `BusinessParty`, `Warehouse`, `InventoryItem`, `BusinessOrder`, `TreasuryAccount`, `FixedAssetItem`, `PayrollRun`, `ResponsibilityCentre`
- **Commerce Learning Academy (Phase 17 — Implemented):** `LearningCourse`, `LearningQuestion`, `LearningProgress`, `ExamAttempt`
- **Multi-Entity Consolidation & Global (Phase 18 — Implemented):** `FxRate`, `ConsolidationGroup`, `ConsolidationMember`, `IntercompanyTransaction`
- **Production Security & Governance (Phase 19 — Implemented):** `ApprovalRequest` (completing all `MASTER_SPEC.md` PART 19 core entities)
