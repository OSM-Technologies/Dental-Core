#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <backup-file.dump>"
  echo "Example: $0 /opt/dental-core/backups/dental-core_20260803_020000.dump"
  exit 1
fi

BACKUP_FILE="$1"
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
DB_NAME="${POSTGRES_DATABASE:-dental-core}"
DB_USER="${POSTGRES_USERNAME:-postgres}"
DB_PASSWORD="${POSTGRES_PASSWORD:-postgres}"

if [[ ! -f "${BACKUP_FILE}" ]]; then
  echo "Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

echo "[$(date)] Restoring ${BACKUP_FILE} into ${DB_NAME}..."
echo "WARNING: this DROPS the current database and recreates it."

read -r -p "Type 'RESTORE' to continue: " CONFIRM
if [[ "${CONFIRM}" != "RESTORE" ]]; then
  echo "Aborted."
  exit 1
fi

if [[ -z "${DB_CONTAINER:-}" ]]; then
  PGPASSWORD="${DB_PASSWORD}" pg_restore -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" \
    --clean --if-exists --no-owner --no-privileges -d "${DB_NAME}" "${BACKUP_FILE}"
else
  docker exec -i "${DB_CONTAINER}" pg_restore -U "${DB_USER}" \
    --clean --if-exists --no-owner --no-privileges -d "${DB_NAME}" < "${BACKUP_FILE}"
fi

echo "[$(date)] Restore completed."
