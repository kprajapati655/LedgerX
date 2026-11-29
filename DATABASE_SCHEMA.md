# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2** (Identity, RBAC, Tenancy, Entities, Fiscal Periods, Audit Logs). Phases 3–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Initial Migration:** `init_phase2_identity_orgs` + RBAC seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2 Tables

- **Identity & Sessions:** `User`, `Session` (SHA-256 token hash, expiration, `revokedAt`)
- **RBAC:** `Role` (`OWNER`, `ADMIN`, `ACCOUNTANT`, `AUDITOR`, `VIEWER`), `Permission`, `RolePermission`, `UserOrganisationRole`
- **Multi-Tenancy & Entities:** `Organisation`, `Entity` (separating `accountingFramework`, `legalJurisdiction`, and `baseCurrency`), `Branch`
- **Fiscal Calendar & Audit:** `FinancialYear`, `AccountingPeriod` (`OPEN | LOCKED | CLOSED`), `AuditLog`

## Planned Core Entities for Phase 3+ (`MASTER_SPEC.md` PART 19)

- **Core Accounting:** `Accounts`, `Journals`, `Vouchers`, `Voucher Lines`, `Ledger Entries`, `Trial Balances`
- **Standards & Reporting:** `Standards`, `Standard Versions`, `Official Sources`, `Accounting Policies`, `Account Mappings`, `Financial Statements`, `Equity Movements`, `Disclosures`, `Reconciliations`
- **Tax, Compliance & Learning:** `Tax Rules`, `Compliance Rules`, `Documents`, `Approvals`, `Learning Courses`, `Questions`, `Exam Attempts`
