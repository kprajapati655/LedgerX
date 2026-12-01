# Milestone 16 Requirements — Phase 18: Multi-Entity and Consolidation

Scoped strictly to **Phase 18** per `MASTER_SPEC.md` (PART 18, 19, 20, 21, 22, 23).

## Phase 18: Multi-Entity and Consolidation

- [x] **P18-01 (Pure Consolidation, FX & Localization Engine):** Implement FX translation (closing/average rates + FCTR), multi-entity/multi-currency/multi-framework consolidation with intercompany eliminations and Non-Controlling Interest (NCI), and multi-language/localized date formatters (`en-IN`, `en-US`, `en-GB`, `hi-IN`, `de-DE`, `ja-JP`) in `@ledgerx/reporting-core`, keeping accounting framework, legal jurisdiction, and entity configuration separate, plus shared contracts (`@ledgerx/shared`), Zod schemas (`@ledgerx/validation`), and unit tests.
- [x] **P18-02 (Consolidation & FX Schema, Migration & API Module):** Add `FxRate`, `ConsolidationGroup`, `ConsolidationMember`, and `IntercompanyTransaction` models to `apps/api/prisma/schema.prisma`, apply migration `add_phase18_multi_entity_consolidation`, and implement `ConsolidationModule` (`/organisations/:organisationId/consolidation/*`) aggregating live multi-entity ledger balances with FX translation, intercompany eliminations, `AuditLog` recording, and unit tests.
- [x] **P18-03 (Consolidation & Global Capabilities UI & Verification):** Build `ConsolidationPage` (`/modules/consolidation`) with Groups/Entities, FX Rates, Intercompany Eliminations, Consolidated Group Report, and live Multi-Language/Localized Date Formatting, wire navigation & routing, add component tests, and run full workspace `build`, `typecheck`, and `test` verification.

## Out of Scope (Deferred to Phase 19)
- Production Security Hardening & Deployment (Phase 19)
