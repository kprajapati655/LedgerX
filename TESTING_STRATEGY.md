# LedgerX — Testing Strategy

## Verification Gates

Every phase and module must pass these gates before completion:

1. **Type Safety (`npm run typecheck`):** Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) across all apps and packages.
2. **Build Verification (`npm run build`):** Clean compilation of all `packages/*`, `apps/api` (NestJS), and `apps/web` (Vite production bundle).
3. **Automated Tests (`npm test`):**
   - **Domain Unit Tests (`packages/accounting-core`):** Vitest tests covering double-entry invariants, minor-unit arithmetic, unbalanced entry rejection, and edge cases.
   - **API Tests (`apps/api`):** Vitest unit/controller tests for health and future service modules.
   - **Web Tests (`apps/web`):** Vitest + React Testing Library smoke and component tests (starting in Phase 1).

## Integrity Rules

- Never mark untested functionality as `Validated`, `Integrated`, or `Production Ready`.
- Never claim tests pass without executing them after the final edit and observing the actual output.
