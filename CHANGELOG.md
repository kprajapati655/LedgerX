# Changelog

All notable changes to LedgerX will be documented in this file.

## [0.1.0] - 2026-11-28 (Milestone 1 — Phase 0)

### Added
- Initialized `npm` workspaces monorepo (`apps/web`, `apps/api`, `packages/*`, `infrastructure/`, `documentation/`, `scripts/`).
- Added master documentation suite (`README.md`, `ARCHITECTURE.md`, `PRODUCT_BLUEPRINT.md`, `DEVELOPMENT_ROADMAP.md`, `DATABASE_SCHEMA.md`, `ACCOUNTING_RULES.md`, `TESTING_STRATEGY.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`).
- Established shared TypeScript configs (`packages/config`), shared types (`packages/shared`), and Zod validation primitives (`packages/validation`).
- Scaffolded `apps/api` (NestJS + Swagger/OpenAPI + `/api/health`) and `apps/web` (Vite + React + TypeScript + Tailwind CSS).
- Implemented `packages/accounting-core` foundation with double-entry types, exact minor-unit money helpers, and journal balance validation tests.
