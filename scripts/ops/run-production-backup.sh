#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OPS_DATA_DIR="${ROOT_DIR}/ops-data"
BACKUP_DIR="${OPS_DATA_DIR}/backups"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "${BACKUP_DIR}"

SQLITE_PATH="${OPS_DATA_DIR}/sqlite/registration.sqlite"
if [[ -f "${SQLITE_PATH}" ]]; then
  cp "${SQLITE_PATH}" "${BACKUP_DIR}/sqlite-${TIMESTAMP}.sqlite"
else
  echo "SQLite file not found at ${SQLITE_PATH}; skipping SQLite copy."
fi

if [[ -d "${OPS_DATA_DIR}/neo4j" ]]; then
  tar -czf "${BACKUP_DIR}/neo4j-${TIMESTAMP}.tar.gz" -C "${OPS_DATA_DIR}" neo4j
else
  echo "Neo4j data directory not found at ${OPS_DATA_DIR}/neo4j; skipping Neo4j archive."
fi

find "${BACKUP_DIR}" -type f -mtime "+${RETENTION_DAYS}" -delete

echo "Backup complete: ${BACKUP_DIR}"
