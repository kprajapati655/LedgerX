# Changelog

All notable changes to LedgerX will be documented in this file.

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
