# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2**, **Phase 3**, **Phase 6**, **Phase 7**, and **Phase 8**. Phases 9–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Migrations:** `init_phase2_identity_orgs`, `add_phase3_accounting_core`, `add_phase6_adjustments`, `add_phase7_financial_statements`, `add_phase8_reconciliation` + RBAC seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2–8 Tables

- **Phase 2 (Identity, RBAC & Tenancy):** `User`, `Session`, `Role`, `Permission`, `RolePermission`, `Organisation`, `UserOrganisationRole`, `Entity`, `Branch`, `FinancialYear`, `AccountingPeriod`, `AuditLog`
- **Phase 3 (Accounting Core):** `Account`, `Voucher`, `VoucherLine`, `LedgerEntry`
- **Phase 6 (Accounting Adjustments):** `AdjustmentSchedule`, `AdjustmentRun`
- **Phase 7 (Financial Statement Studio):** `AccountMapping`, `DisclosureNote`
- **Phase 8 (Cross-Statement Reconciliation):** `ReconciliationRun` (audit-ready release-gate snapshots)

## Planned Core Entities for Phase 9+ (`MASTER_SPEC.md` PART 19)

- **Standards & Compliance:** `Standards`, `Standard Versions`, `Official Sources`, `Accounting Policies`, `Tax Rules`, `Compliance Rules`, `Documents`, `Approvals`
- **Learning Academy:** `Learning Courses`, `Questions`, `Exam Attempts`
