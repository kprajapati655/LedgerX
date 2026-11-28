# Milestone 1 Requirements — LedgerX (PART 24, Tasks 1–10)

Scoped strictly to **Phase 0** and **Phase 1** per `MASTER_SPEC.md` PART 24.

## Phase 0: Project Foundation, Documentation & Architecture

- [ ] **P0-01 (Task 1 — Environment Inspection):** Verify Node.js, npm, TypeScript compatibility, and workspace tooling constraints on Windows.
- [ ] **P0-02 (Task 2 — Monorepo Structure):** Initialize root `package.json` with npm workspaces and create clean directory structure:
  - `apps/web/`, `apps/api/`
  - `packages/shared/`, `packages/validation/`, `packages/accounting-core/`, `packages/standards-core/`, `packages/reporting-core/`, `packages/ui/`, `packages/config/`
  - `infrastructure/`, `documentation/`, `scripts/`
- [ ] **P0-03 (Task 3 — Master Documentation):** Create and populate the 9 required master documentation files (PART 23):
  - `README.md`, `ARCHITECTURE.md`, `PRODUCT_BLUEPRINT.md`, `DEVELOPMENT_ROADMAP.md`, `DATABASE_SCHEMA.md`, `ACCOUNTING_RULES.md`, `TESTING_STRATEGY.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`
- [ ] **P0-04 (Task 4 — Tech Stack & Dependency Verification):** Install and verify compatible versions of React, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod (in `apps/web`), NestJS + Swagger/OpenAPI (in `apps/api`), and shared TypeScript/test tooling (e.g. Vitest).
- [ ] **P0-05 (Task 5 — Application Architecture):** Establish `apps/web/src/` module folders (`app/`, `components/`, `features/`, `hooks/`, `services/`, `routes/`, `styles/`, `utils/`), `apps/api/src/` module structure (health/bootstrap module + Swagger setup), and root TypeScript/build scripts.
- [ ] **P0-06 (Task 9 — Accounting Core Foundation):** Prepare `packages/accounting-core/` with foundational domain types (e.g., `AccountType`, `NormalBalance`, `CurrencyAmount`/decimal precision helpers, `JournalLine`/`JournalEntry` interfaces, double-entry balance invariant validator) and unit tests — without implementing full Phase 3+ persistence/posting workflows.

## Phase 1: Design System, App Shell & Empty-State Dashboard

- [ ] **P1-01 (Task 6 — Professional Design System):** Create restrained, enterprise-grade design tokens (typography, neutral/slate palette, semantic status colors, spacing, tabular numerals `tabular-nums`, borders) and core UI primitives (`packages/ui` and/or `apps/web/src/styles/`) following PART 20 rules (no neon gradients, no glassmorphism, no random emojis, no fake metrics).
- [ ] **P1-02 (Task 7 — Application Shell & Navigation):** Build the main LedgerX desktop-first responsive application shell (`AppShell`, structured sidebar navigation grouping the LedgerX ecosystem modules with clear status/availability indicators, top header bar with entity/period context placeholder, and React Router routes).
- [ ] **P1-03 (Task 8 — Empty-State Dashboard):** Build the initial Home Dashboard (`/`) with clearly identified, honest empty states (no fabricated KPIs, no fake charts, no mock balances), guiding the user on what is not yet configured (Organisation/Entity setup, Chart of Accounts, Journal Entries — deferred to Phase 2+).
- [ ] **P1-04 (Task 10 — Initial Build, Type Checks & Tests):** Verify workspace-wide `typecheck`, `build` (`apps/web`, `apps/api`, `packages/*`), and automated unit tests (`packages/accounting-core`, `apps/web`, `apps/api`), reporting actual command outputs with zero fabricated results.

## Out of Scope (Deferred to Future Milestones)
- Phase 2: Authentication, organisations, and entities
- Phase 3+: Full Accounting Core persistence, Chart of Accounts, Journals, Vouchers, General Ledger, Trial Balance, Financial Statements, Standards Intelligence, Audit, Taxation, Learning Academy, Multi-Entity Consolidation.
