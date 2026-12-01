# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2**, **Phase 3**, **Phase 6**, **Phase 7**, **Phase 8**, **Phase 9**, **Phase 10**, and **Phase 11**. Phases 12–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Migrations:** `init_phase2_identity_orgs`, `add_phase3_accounting_core`, `add_phase6_adjustments`, `add_phase7_financial_statements`, `add_phase8_reconciliation`, `add_phase9_standards_intelligence`, `add_phase10_schedule_iii_caro`, `add_phase11_ifrs18` + RBAC & starter standards seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2–11 Tables

- **Phase 2 (Identity, RBAC & Tenancy):** `User`, `Session`, `Role`, `Permission`, `RolePermission`, `Organisation`, `UserOrganisationRole`, `Entity`, `Branch`, `FinancialYear`, `AccountingPeriod`, `AuditLog`
- **Phase 3 (Accounting Core):** `Account`, `Voucher`, `VoucherLine`, `LedgerEntry`
- **Phase 6 (Accounting Adjustments):** `AdjustmentSchedule`, `AdjustmentRun`
- **Phase 7 (Financial Statement Studio):** `AccountMapping`, `DisclosureNote`
- **Phase 8 (Cross-Statement Reconciliation):** `ReconciliationRun`
- **Phase 9 (Standards Intelligence):** `OfficialSource`, `Standard`, `StandardVersion`, `AccountingPolicy`
- **Phase 10 (Schedule III & CARO 2020):** `EntityComplianceProfile`, `CaroClauseAssessment`
- **Phase 11 (IFRS 18):** `Ifrs18EntityConfig` (`earlyApplication`, `transitionNotes`), `Ifrs18AccountClassification` (`Ifrs18Category`, `disaggregationGroup`), `Ifrs18Mpm` (`Ifrs18ComparableSubtotal`, `adjustmentsJson`)

## Planned Core Entities for Phase 12+ (`MASTER_SPEC.md` PART 19)

- **Tax, Compliance & Learning:** `Tax Rules`, `Documents`, `Approvals`, `Learning Courses`, `Questions`, `Exam Attempts`
