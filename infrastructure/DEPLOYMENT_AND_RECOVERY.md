# LedgerX Production Deployment, Security & Recovery Runbook

## 1. Security Controls (`MASTER_SPEC.md` PART 19)
- **Authentication & Sessions:** Password hashing via `scrypt` + per-user random salt, signed bearer tokens (`JWT_SECRET`), and database-backed `Session` records.
- **Authorization & Tenant Isolation:** `JwtAuthGuard` + `OrganisationRbacGuard` + `@RequirePermissions(...)` enforcing organisation isolation and entity-level access checks.
- **Encryption:** AES-256-GCM authenticated encryption (`apps/api/src/modules/common/security/encryption.util.ts`) keyed by `ENCRYPTION_KEY`.
- **HTTP Hardening & Rate Limiting:** `securityHeadersMiddleware` (`nosniff`, `DENY`, `HSTS`, `no-referrer`, `Permissions-Policy`) and `rateLimiterMiddleware` (`RATE_LIMIT_MAX`).
- **Immutability & Auditability:** Financial period locks, voucher reversal-only policy, and SHA-256 hash-chained `AuditLog` entries (`/audit/logs/verify`).

## 2. Production Container Deployment
1. Copy `infrastructure/.env.production.example` to `infrastructure/.env.production` and populate strong secrets (`POSTGRES_PASSWORD`, `JWT_SECRET`, `ENCRYPTION_KEY`).
2. Launch behind a TLS-terminating reverse proxy / load balancer:
   ```bash
   docker compose -f infrastructure/docker-compose.prod.yml --env-file infrastructure/.env.production up -d --build
   ```
3. Verify readiness:
   - `GET /api/health/readiness` -> `{ "status": "ready", "databaseConnected": true }`
   - `GET /api/health/security-posture` -> confirms `encryptionConfigured`, `securityHeadersEnabled`, `rateLimitingEnabled`, and `tamperEvidentAuditChain`.

## 3. Backup & Disaster Recovery
- **Automated Backup (Linux/macOS):** `./scripts/backup-db.sh /var/backups/ledgerx`
- **Automated Backup (Windows):** `./scripts/backup-db.ps1 -OutputDir C:\backups\ledgerx`
- **Restore:** `./scripts/restore-db.sh /var/backups/ledgerx/ledgerx_<timestamp>.dump`
- **Post-Restore Verification:** Run `npx prisma migrate status --schema=apps/api/prisma/schema.prisma` and check `GET /api/health/readiness` + `GET .../audit/logs/verify`.
