#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
OUTPUT_DIR="${1:-./backups}"
mkdir -p "$OUTPUT_DIR"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE="${OUTPUT_DIR}/ledgerx_${TIMESTAMP}.dump"

pg_dump --format=custom --no-owner --file="$BACKUP_FILE" "$DATABASE_URL"
echo "Backup completed: $BACKUP_FILE"
