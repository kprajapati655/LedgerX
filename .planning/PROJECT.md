# LedgerX — Project Context

## Overview
**LedgerX** is a unified professional accounting, finance, commerce, compliance, audit, and professional learning ecosystem built from scratch (`MASTER_SPEC.md`).

### Core Philosophy
```
SOURCE DOCUMENT → TRANSACTION RECOGNITION → ACCOUNTING TREATMENT → ACCOUNTING STANDARD
→ JOURNAL / VOUCHER → GENERAL LEDGER → TRIAL BALANCE → ADJUSTMENTS
→ FINANCIAL STATEMENTS → DISCLOSURES → COMPLIANCE → AUDIT TRAIL
```
Every stage connects to the next. Accounting accuracy, regulatory accuracy, data integrity, and architecture quality take precedence over shortcuts or visual appearance.

## Current Milestone Scope
**Milestone 1: Foundation & Application Shell (PART 24, Tasks 1–10)**
- **Phase 0**: Monorepo setup, master documentation files, technology stack & dependency verification, application architecture, and Accounting Core foundation.
- **Phase 1**: Initial professional design system, main application shell and navigation, empty-state dashboard, and initial build, type checks, and tests.

> **Strict Boundary:** Phase 2 (Authentication, Organisations & Entities) and beyond are **out of scope** for this milestone and must not be implemented yet.

## Target Technology Stack (PART 3 & PART 4)
- **Monorepo**: `npm` workspaces (`apps/web`, `apps/api`, `packages/*`)
- **Frontend (`apps/web`)**: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod
- **Backend (`apps/api`)**: Node.js, TypeScript, NestJS, REST API, Swagger / OpenAPI
- **Database (foundation/schema prep in later phases)**: PostgreSQL, Prisma ORM
- **Shared Packages (`packages/`)**: `shared`, `validation`, `accounting-core`, `standards-core`, `reporting-core`, `ui`, `config`
- **Additional Top-Level Directories**: `infrastructure/`, `documentation/`, `scripts/`

## Environment Constraints (Verified)
- **OS**: Windows
- **Node.js**: `v26.13.1`
- **Package Manager**: `npm 11.20.0` (`pnpm` is not installed; use `npm` workspaces)
- **Git**: Not installed / not available in PATH (`.git` not initialized)

## UI/UX & Quality Rules (PART 20, 22, 23)
- **Visual Direction**: Restrained colours, clear hierarchy, accurate numerical alignment, readable financial statements, desktop-first responsive layout.
- **Avoid**: Generic AI dashboard look, neon gradients, excessive purple/blue, glassmorphism, glowing borders, unnecessary animations, random emojis, fake metrics, fake testimonials, repetitive card layouts.
- **Verification**: Never mark untested functionality as Production Ready; run actual builds, type checks, and tests and report real output.
