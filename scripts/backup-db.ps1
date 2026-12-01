param(
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [string]$OutputDir = "./backups"
)

if (-not $DatabaseUrl) {
  Write-Error "DATABASE_URL is required."
  exit 1
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $OutputDir "ledgerx_$timestamp.dump"

pg_dump --format=custom --no-owner --file=$backupFile $DatabaseUrl
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Host "Backup completed: $backupFile"
