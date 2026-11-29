# Changelog

All notable changes to LedgerX will be documented in this file.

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
