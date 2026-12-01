# Milestone 7 Requirements — Phase 9: Standards Intelligence

Scoped strictly to **Phase 9** per `MASTER_SPEC.md` (PART 7, 19, 20, 21, 22, 23).

## Phase 9: Standards Intelligence

- [x] **P9-01 (Pure Standards Core in `@ledgerx/standards-core`):** Implement domain types (`StandardBody`, `SourceVerificationStatus`), factual starter catalogue (IFRS, IAS, Ind AS, US GAAP/ASC), search/paragraph filter, framework comparison, and version comparison helpers with unit tests. Never invent standards or conflate source identification with source verification.
- [x] **P9-02 (Standards & Policies Schema & RBAC):** Add `Standard`, `StandardVersion`, `OfficialSource`, and `AccountingPolicy` models to `apps/api/prisma/schema.prisma`, apply migration, and seed `standards:read`/`standards:manage` permissions plus starter standards.
- [x] **P9-03 (Standards & Policies API Module):** Implement `StandardsModule` (`/api/standards`, `/compare`, `/versions`, `/verify`, and entity `/policies`) with `AuditLog` recording and unit tests.
- [x] **P9-04 (Standards Intelligence UI):** Build `StandardsIntelligencePage` (`/modules/standards`) with Catalogue/Search, Framework Comparison, Add/Verify Standard, and Entity Accounting Policies tabs, plus component tests.
- [x] **P9-05 (Verification & Documentation):** Pass all unit tests, workspace `build` and `typecheck`, and update `DATABASE_SCHEMA.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, and `.planning/STATE.md`.

## Out of Scope (Deferred to Phase 10+)
- Schedule III Division I/II/III and CARO (Phase 10)
- IFRS 18 presentation engine (Phase 11)
- Source Document Simulator, Audit, Taxation, Learning Academy (Phases 12–18)
