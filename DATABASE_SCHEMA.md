# LedgerX — Database Schema

**Status:** `Validated` for **Phase 2**, **Phase 3**, **Phase 6**, and **Phase 7**. Phases 8–19 tables remain `Not Started`.

## Technology

- **Database:** PostgreSQL (`localhost:5432/ledgerx`)
- **ORM:** Prisma (`apps/api/prisma/schema.prisma`)
- **Migrations:** `init_phase2_identity_orgs`, `add_phase3_accounting_core`, `add_phase6_adjustments`, `add_phase7_financial_statements` + RBAC seed (`apps/api/prisma/seed.ts`)

## Implemented Phase 2 Tables

- **Identity & Sessions:** `User`, `Session` (SHA-256 token hash, expiration, `revokedAt`)
- **RBAC:** `Role` (`OWNER`, `ADMIN`, `ACCOUNTANT`, `AUDITOR`, `VIEWER`), `Permission`, `RolePermission`, `UserOrganisationRole`
- **Multi-Tenancy & Entities:** `Organisation`, `Entity` (separating `accountingFramework`, `legalJurisdiction`, and `baseCurrency`), `Branch`
- **Fiscal Calendar & Audit:** `FinancialYear`, `AccountingPeriod` (`OPEN | LOCKED | CLOSED`), `AuditLog`

## Implemented Phase 3 Tables

- **Chart of Accounts:** `Account` (self-referencing `parentId`, `AccountType`, `NormalBalance`, `AccountClassification`, `isGroup`, `BigInt openingBalanceMinor`, `openingBalanceSide`)
- **Vouchers & Journals:** `Voucher` (`VoucherType` 13 types, `VoucherStatus` `DRAFT | POSTED | REVERSED`, `BigInt totalDebitMinor`, `BigInt totalCreditMinor`, `reversedByVoucherId`), `VoucherLine` (`BigInt debitMinor`, `BigInt creditMinor`)
- **General Ledger:** `LedgerEntry` (immutable posting rows linked to `Entity`, `AccountingPeriod`, `Account`, `Voucher`, `VoucherLine`)

## Implemented Phase 6 Tables

- **Accounting Adjustments:** `AdjustmentSchedule`, `AdjustmentRun` (unique per `[scheduleId, accountingPeriodId]`, linked to posted `Voucher`)

## Implemented Phase 7 Tables

- **Financial Statement Studio:** `AccountMapping` (account-to-statement line category and note number), `DisclosureNote` (entity-level structured notes to accounts)

## Planned Core Entities for Phase 8+ (`MASTER_SPEC.md` PART 19)

- **Standards & Reconciliation:** `Standards`, `Standard Versions`, `Official Sources`, `Accounting Policies`, `Reconciliations`
- **Tax, Compliance & Learning:** `Tax Rules`, `Compliance Rules`, `Documents`, `Approvals`, `Learning Courses`, `Questions`, `Exam Attempts`
