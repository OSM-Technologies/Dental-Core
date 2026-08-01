#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/dental-core/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_CONTAINER="${DB_CONTAINER:-dental-core-postgres_database-1}"
DB_NAME="${POSTGRES_DATABASE:-dental-core}"
DB_USER="${POSTGRES_USERNAME:-postgres}"
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "[$(date)] Starting backup of ${DB_NAME}..."

docker exec "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -Fc -d "${DB_NAME}" > "${BACKUP_FILE}"

echo "[$(date)] Backup saved: ${BACKUP_FILE}"

find "${BACKUP_DIR}" -name "${DB_NAME}_*.dump" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date)] Cleaned backups older than ${RETENTION_DAYS} days."
