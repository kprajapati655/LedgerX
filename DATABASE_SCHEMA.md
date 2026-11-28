# LedgerX — Database Schema

**Status:** `Not Started` (Database provisioning and Prisma schema implementation begin in **Phase 2+**)

## Planned Technology

- **Database:** PostgreSQL
- **ORM:** Prisma
- **Integrity Rules:** Foreign key constraints, explicit indexes, database transactions for all posting operations, and period-lock enforcement.

## Planned Core Entities (`MASTER_SPEC.md` PART 19)

- **Identity & Tenancy:** `Users`, `Roles`, `Permissions`, `Organisations`, `Entities`, `Branches`
- **Fiscal & Currency:** `Financial Years`, `Accounting Periods`, `Currencies`, `Exchange Rates`
- **Core Accounting:** `Accounts`, `Journals`, `Vouchers`, `Voucher Lines`, `Ledger Entries`, `Trial Balances`
- **Standards & Reporting:** `Standards`, `Standard Versions`, `Official Sources`, `Accounting Policies`, `Account Mappings`, `Financial Statements`, `Equity Movements`, `Disclosures`, `Reconciliations`
- **Tax, Compliance & Audit:** `Tax Rules`, `Compliance Rules`, `Audit Logs`, `Documents`, `Approvals`
- **Learning Academy:** `Learning Courses`, `Questions`, `Exam Attempts`
