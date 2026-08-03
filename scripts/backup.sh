#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/dental-core/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
DB_NAME="${POSTGRES_DATABASE:-dental-core}"
DB_USER="${POSTGRES_USERNAME:-postgres}"
DB_PASSWORD="${POSTGRES_PASSWORD:-postgres}"
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "[$(date)] Starting backup of ${DB_NAME}..."

# Two execution modes:
# 1. Inside the backup cron container (default): pg_dump connects over TCP
#    using the POSTGRES_* variables (PGPASSWORD is exported below).
# 2. On the host: set DB_CONTAINER=<name> to run pg_dump through
#    `docker exec` into the postgres container (no local client needed).
if [[ -z "${DB_CONTAINER:-}" ]]; then
  PGPASSWORD="${DB_PASSWORD}" pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -Fc -d "${DB_NAME}" > "${BACKUP_FILE}"
else
  docker exec "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -Fc -d "${DB_NAME}" > "${BACKUP_FILE}"
fi

echo "[$(date)] Backup saved: ${BACKUP_FILE}"

find "${BACKUP_DIR}" -name "${DB_NAME}_*.dump" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date)] Cleaned backups older than ${RETENTION_DAYS} days."
