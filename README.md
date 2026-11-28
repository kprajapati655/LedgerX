# LedgerX

**Global Accounting, Finance, Commerce, Compliance, Audit and Professional Learning Platform**

LedgerX is an interconnected professional ecosystem connecting source documents, transaction recognition, accounting standards, double-entry journals and vouchers, general ledger, trial balance, adjustments, financial statements, disclosures, compliance, and audit trails.

## Monorepo Layout

```text
ledgerx/
├── apps/
│   ├── web/              # React + TypeScript + Vite + Tailwind CSS frontend
│   └── api/              # NestJS + TypeScript + Swagger/OpenAPI backend
├── packages/
│   ├── accounting-core/  # Pure TypeScript double-entry domain types & invariants
│   ├── config/           # Shared TypeScript configurations
│   ├── reporting-core/   # Financial statement engine (Phase 7+)
│   ├── shared/           # Cross-workspace types and constants
│   ├── standards-core/   # IFRS / Ind AS / US GAAP / Schedule III core (Phase 9+)
│   ├── ui/               # Enterprise design system primitives (Phase 1)
│   └── validation/       # Shared Zod validation schemas
├── infrastructure/       # Database, cache, and deployment configs (Phase 2+)
├── documentation/        # Supplementary ADRs and module specs
└── scripts/              # Developer and verification scripts
```

## Prerequisites

- **Node.js** >= 20 (verified on `v26.13.1`)
- **npm** >= 10 (verified on `11.20.0`)

## Workspace Commands

```bash
npm install          # Install all workspace dependencies
npm run typecheck    # Run TypeScript type checks across workspaces
npm run build        # Build packages, API, and web app
npm test             # Run automated unit tests across workspaces
npm run dev:api      # Start NestJS API server (dev watch mode)
npm run dev:web      # Start Vite React dev server
```

## Current Milestone

Scoped strictly to **Milestone 1 (PART 24, Tasks 1–10)**:
- **Phase 0**: Project foundation, master documentation, dependency verification, architecture, and Accounting Core foundation.
- **Phase 1**: Design system, application shell, and empty-state dashboard.
