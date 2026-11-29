# Milestone 2 Requirements — Phase 2: Authentication, Organisations & Entities

Scoped strictly to **Phase 2** per `MASTER_SPEC.md` (PART 3, 4, 18, 19, 21, 22, 23).

## Phase 2: Authentication, Organisations & Entities

- [x] **P2-01 (PostgreSQL & Prisma Foundation):** Configure Prisma ORM in `apps/api` targeting local PostgreSQL (`localhost:5432/ledgerx`), create `PrismaModule`/`PrismaService`, `.env.example`, and initial database migration.
- [x] **P2-02 (Relational Identity & Tenancy Schema):** Model and migrate `User`, `Role`, `Permission`, `RolePermission`, `UserOrganisationRole`, `Session`, `Organisation`, `Entity`, `Branch`, `FinancialYear`, `AccountingPeriod`, and `AuditLog` with foreign keys, indexes, and separate `accountingFramework`, `legalJurisdiction`, and `baseCurrency` on `Entity` (PART 18 & PART 19).
- [x] **P2-03 (Authentication & Secure Sessions):** Implement `register`, `login`, `logout`, `refresh`, and `me` endpoints in `apps/api/src/modules/authentication/` using salted password hashing (`scrypt` or `bcryptjs`), JWT access tokens, and persisted revocable sessions.
- [x] **P2-04 (RBAC & Organisation Isolation):** Implement `JwtAuthGuard`, `PermissionsGuard`, and `OrganisationGuard` enforcing role-based permissions (`OWNER`, `ADMIN`, `ACCOUNTANT`, `AUDITOR`, `VIEWER`) and strict cross-organisation tenant isolation.
- [x] **P2-05 (Organisations, Entities, Branches & Periods API):** Implement CRUD/lifecycle endpoints for Organisations, Entities, Branches, Financial Years, and Accounting Periods (including period lock/unlock with `AuditLog` recording) plus Swagger/OpenAPI schemas and shared Zod DTOs in `packages/validation`.
- [x] **P2-06 (Frontend Auth & Context Switcher):** Implement `/login` and `/register` pages, auth session state, protected routes, and live Organisation / Entity / Accounting Period selector in `TopBar` (`apps/web`).
- [x] **P2-07 (Workspace & Administration UI):** Implement real Organisation, Entity, Branch, and Financial Year/Period management screens in `/workspace` and `/modules/administration`, and connect `DashboardPage` readiness status to live API state.
- [x] **P2-08 (Verification & Documentation):** Pass unit/integration tests (`apps/api`, `apps/web`), workspace `build` and `typecheck`, and update `DATABASE_SCHEMA.md`, `PROJECT_STATUS.md`, and `CHANGELOG.md`.

## Out of Scope (Deferred to Phase 3+)
- Phase 3+: Accounting Core persistence, Chart of Accounts, Journals, Vouchers, General Ledger, Trial Balance, Financial Statements, Standards Intelligence, Audit, Taxation, Learning Academy.
