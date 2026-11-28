# LedgerX — Architecture

## Architectural Principles

1. **Strict Separation of Concerns**: Keep presentation, API transport, validation, domain models, accounting calculations, regulatory policies, and data access decoupled.
2. **Pure Domain Cores**: `packages/accounting-core`, `packages/standards-core`, and `packages/reporting-core` have zero framework or database dependencies so accounting invariants are fast, deterministic, and unit-testable in isolation.
3. **Single Source of Truth for Validation**: `packages/validation` houses shared Zod schemas usable by both `apps/web` (React Hook Form) and `apps/api` (request validation).
4. **Dependency-Driven Phasing**: Features are built in dependency order (`MASTER_SPEC.md` PART 21). No phase skips its prerequisites.

## Workspace Dependency Graph

```text
apps/web  ──▶ @ledgerx/ui, @ledgerx/validation, @ledgerx/shared
apps/api  ──▶ @ledgerx/accounting-core, @ledgerx/validation, @ledgerx/shared
packages/accounting-core  (standalone pure TypeScript)
packages/validation       ──▶ zod
packages/shared           (standalone pure TypeScript)
packages/ui               ──▶ react
```

## Frontend Architecture (`apps/web/src/`)

- `app/` — Root `App`, providers (QueryClient, Router)
- `components/` — Reusable application-level UI components
- `features/` — Domain-sliced UI modules (dashboard, workspace, accounting, vouchers, ledger, trial-balance, financial-statements, standards, schedule-iii, audit, compliance, taxation, analysis, business, learning, documents, reports, administration)
- `hooks/` — Shared React hooks
- `services/` — API client and query/mutation wrappers
- `routes/` — Route definitions and navigation metadata
- `styles/` — Design tokens and Tailwind CSS entrypoints
- `utils/` — Formatting and presentation helpers

## Backend Architecture (`apps/api/src/`)

- `main.ts` — NestJS bootstrap, `/api` prefix, global `ValidationPipe`, Swagger/OpenAPI at `/api/docs`
- `app.module.ts` — Root module composition
- `modules/health/` — Service health check (`GET /api/health`)
- `modules/common/` & `modules/configuration/` — Cross-cutting helpers and environment configuration
- Planned modules (Phase 2+): `authentication`, `users`, `organisations`, `entities`, `accounting`, `chart-of-accounts`, `journals`, `vouchers`, `ledger`, `trial-balance`, `standards`, `policies`, `financial-statements`, `schedule-iii`, `audit`, `compliance`, `taxation`, `documents`, `reporting`, `learning`, `database`
