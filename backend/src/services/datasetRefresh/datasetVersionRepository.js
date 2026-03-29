/* Purpose: Persist UC-38 candidate and published dataset versions with SQLite-backed active dataset continuity. */

import { ApiError } from '../../api/error-handler.js';
import {
  createCandidateDatasetVersion,
  createPublishedDatasetVersion,
  PUBLISHED_DATASET_STATUSES
} from '../../models/datasetRefresh/index.js';

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

function cloneSnapshot(snapshot) {
  return Array.isArray(snapshot) ? structuredClone(snapshot) : [];
}

function serializeSnapshot(snapshot) {
  return JSON.stringify(Array.isArray(snapshot) ? snapshot : []);
}

function deserializeSnapshot(snapshot) {
  try {
    const parsed = JSON.parse(snapshot ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createInitialDataset(clock, maxDatasetStalenessHours) {
  const publishedAt = new Date(clock.now().getTime() - (12 * 60 * 60 * 1000)).toISOString();
  const stalenessDeadlineAt = new Date(
    Date.parse(publishedAt) + (maxDatasetStalenessHours * 60 * 60 * 1000)
  ).toISOString();

  return {
    ...createPublishedDatasetVersion({
      datasetVersionId: 'dataset-bootstrap',
      publicationStatus: PUBLISHED_DATASET_STATUSES.ACTIVE,
      publishedAt,
      publishedFromRefreshRunId: 'bootstrap-refresh-run',
      sourceCutoffAt: publishedAt,
      stalenessDeadlineAt
    }),
    relationshipSnapshot: []
  };
}

function mapCandidateRowToRecord(row) {
  if (!row) {
    return null;
  }

  return {
    ...createCandidateDatasetVersion({
      appliedAt: row.applied_at,
      candidateVersionId: row.candidate_version_id,
      changeRecordCount: row.change_record_count,
      integrityStatus: row.integrity_status,
      refreshRunId: row.refresh_run_id,
      sourceWindowEndAt: row.source_window_end_at,
      sourceWindowStartAt: row.source_window_start_at,
      validationStatus: row.validation_status
    }),
    relationshipSnapshot: deserializeSnapshot(row.relationship_snapshot)
  };
}

function mapPublishedRowToRecord(row) {
  if (!row) {
    return null;
  }

  return {
    ...createPublishedDatasetVersion({
      datasetVersionId: row.dataset_version_id,
      publicationStatus: row.publication_status,
      publishedAt: row.published_at,
      publishedFromRefreshRunId: row.published_from_refresh_run_id,
      sourceCutoffAt: row.source_cutoff_at,
      stalenessDeadlineAt: row.staleness_deadline_at
    }),
    relationshipSnapshot: deserializeSnapshot(row.relationship_snapshot)
  };
}

function createSqliteBackedDatasetVersionRepository({
  clock,
  db,
  loadCurrentRelationshipSnapshot = null,
  maxDatasetStalenessHours,
  persistRelationshipSnapshots = true
}) {
  const candidateSnapshotsById = new Map();
  const publishedSnapshotsById = new Map();

  const selectPublishedByIdStatement = db.prepare(`
    SELECT
      dataset_version_id,
      publication_status,
      published_at,
      published_from_refresh_run_id,
      source_cutoff_at,
      staleness_deadline_at,
      relationship_snapshot,
      is_current
    FROM dataset_refresh_published_versions
    WHERE dataset_version_id = ?
  `);

  const selectCurrentDatasetStatement = db.prepare(`
    SELECT
      dataset_version_id,
      publication_status,
      published_at,
      published_from_refresh_run_id,
      source_cutoff_at,
      staleness_deadline_at,
      relationship_snapshot,
      is_current
    FROM dataset_refresh_published_versions
    WHERE is_current = 1
    LIMIT 1
  `);

  const selectCandidateExistsStatement = db.prepare(`
    SELECT candidate_version_id
    FROM dataset_refresh_candidate_versions
    WHERE candidate_version_id = ?
    LIMIT 1
  `);

  function normalizeSnapshot(snapshot) {
    return Array.isArray(snapshot) ? cloneSnapshot(snapshot) : [];
  }

  function cachePublishedSnapshot(datasetVersionId, snapshot, { isCurrent }) {
    if (persistRelationshipSnapshots || isCurrent) {
      publishedSnapshotsById.set(datasetVersionId, normalizeSnapshot(snapshot));
      return;
    }

    publishedSnapshotsById.delete(datasetVersionId);
  }

  function serializeSnapshotForStorage(snapshot) {
    return serializeSnapshot(persistRelationshipSnapshots ? snapshot : []);
  }

  function getResolvedCurrentRelationshipSnapshot() {
    if (typeof loadCurrentRelationshipSnapshot !== 'function') {
      return null;
    }

    try {
      const snapshot = loadCurrentRelationshipSnapshot();
      return Array.isArray(snapshot) ? cloneSnapshot(snapshot) : null;
    } catch {
      return null;
    }
  }

  function resolveCandidateSnapshot(candidateVersionId, serializedSnapshot) {
    if (candidateSnapshotsById.has(candidateVersionId)) {
      return cloneSnapshot(candidateSnapshotsById.get(candidateVersionId));
    }

    return deserializeSnapshot(serializedSnapshot);
  }

  function resolvePublishedSnapshot(row) {
    const datasetVersionId = row?.dataset_version_id;
    if (datasetVersionId && publishedSnapshotsById.has(datasetVersionId)) {
      return cloneSnapshot(publishedSnapshotsById.get(datasetVersionId));
    }

    const persistedSnapshot = deserializeSnapshot(row?.relationship_snapshot);
    if (row?.is_current === 1) {
      const currentSnapshot = getResolvedCurrentRelationshipSnapshot();
      if (Array.isArray(currentSnapshot) && currentSnapshot.length > 0) {
        return currentSnapshot;
      }
    }

    return persistedSnapshot;
  }

  function getPublishedDatasetOrThrow(datasetVersionId) {
    const row = selectPublishedByIdStatement.get(datasetVersionId);
    const mappedRow = mapPublishedRowToRecord(row);
    const publishedDataset = mappedRow
      ? {
        ...mappedRow,
        relationshipSnapshot: resolvePublishedSnapshot(row)
      }
      : null;
    if (!publishedDataset) {
      throw new ApiError({
        errorCode: 'active_validation_dataset_not_found',
        message: `No published validation dataset exists for ${datasetVersionId}.`,
        status: 404
      });
    }

    return publishedDataset;
  }

  function getCurrentPublishedRowOrThrow() {
    const row = selectCurrentDatasetStatement.get();
    if (!row) {
      throw new ApiError({
        errorCode: 'active_validation_dataset_not_found',
        message: 'No published validation dataset exists for the current active slot.',
        status: 404
      });
    }
    return row;
  }

  function insertOrUpdatePublishedDataset({ isCurrent, publishedDataset }) {
    cachePublishedSnapshot(
      publishedDataset.datasetVersionId,
      publishedDataset.relationshipSnapshot,
      { isCurrent }
    );

    db.prepare(`
      INSERT INTO dataset_refresh_published_versions (
        dataset_version_id,
        publication_status,
        published_at,
        published_from_refresh_run_id,
        source_cutoff_at,
        staleness_deadline_at,
        relationship_snapshot,
        is_current
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(dataset_version_id) DO UPDATE SET
        publication_status = excluded.publication_status,
        published_at = excluded.published_at,
        published_from_refresh_run_id = excluded.published_from_refresh_run_id,
        source_cutoff_at = excluded.source_cutoff_at,
        staleness_deadline_at = excluded.staleness_deadline_at,
        relationship_snapshot = excluded.relationship_snapshot,
        is_current = excluded.is_current
    `).run(
      publishedDataset.datasetVersionId,
      publishedDataset.publicationStatus,
      publishedDataset.publishedAt,
      publishedDataset.publishedFromRefreshRunId,
      publishedDataset.sourceCutoffAt,
      publishedDataset.stalenessDeadlineAt,
      serializeSnapshotForStorage(publishedDataset.relationshipSnapshot),
      isCurrent ? 1 : 0
    );
  }

  if (!selectCurrentDatasetStatement.get()) {
    const initialDataset = createInitialDataset(clock, maxDatasetStalenessHours);
    insertOrUpdatePublishedDataset({
      isCurrent: true,
      publishedDataset: initialDataset
    });
  }

  return {
    createCandidateVersion(input) {
      const candidateVersion = createCandidateDatasetVersion(input);
      db.prepare(`
        INSERT INTO dataset_refresh_candidate_versions (
          candidate_version_id,
          applied_at,
          change_record_count,
          integrity_status,
          refresh_run_id,
          source_window_end_at,
          source_window_start_at,
          validation_status,
          relationship_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        candidateVersion.candidateVersionId,
        candidateVersion.appliedAt,
        candidateVersion.changeRecordCount,
        candidateVersion.integrityStatus,
        candidateVersion.refreshRunId,
        candidateVersion.sourceWindowEndAt,
        candidateVersion.sourceWindowStartAt,
        candidateVersion.validationStatus,
        serializeSnapshotForStorage(input.relationshipSnapshot ?? [])
      );
      candidateSnapshotsById.set(
        candidateVersion.candidateVersionId,
        normalizeSnapshot(input.relationshipSnapshot)
      );
      return cloneRecord(this.getCandidateVersion(candidateVersion.candidateVersionId));
    },
    getCandidateVersion(candidateVersionId) {
      const row = db
        .prepare(`
          SELECT
            candidate_version_id,
            applied_at,
            change_record_count,
            integrity_status,
            refresh_run_id,
            source_window_end_at,
            source_window_start_at,
            validation_status,
            relationship_snapshot
          FROM dataset_refresh_candidate_versions
          WHERE candidate_version_id = ?
        `)
        .get(candidateVersionId);
      const candidateRecord = mapCandidateRowToRecord(row);

      return cloneRecord(
        candidateRecord
          ? {
            ...candidateRecord,
            relationshipSnapshot: resolveCandidateSnapshot(
              row.candidate_version_id,
              row.relationship_snapshot
            )
          }
          : null
      );
    },
    getCurrentDataset() {
      const row = getCurrentPublishedRowOrThrow();
      return cloneRecord({
        ...mapPublishedRowToRecord(row),
        relationshipSnapshot: resolvePublishedSnapshot(row)
      });
    },
    getCurrentDatasetOrThrow() {
      const row = getCurrentPublishedRowOrThrow();
      return cloneRecord({
        ...mapPublishedRowToRecord(row),
        relationshipSnapshot: resolvePublishedSnapshot(row)
      });
    },
    getDatasetById(datasetVersionId) {
      return cloneRecord(getPublishedDatasetOrThrow(datasetVersionId));
    },
    listPublishedDatasets() {
      return db
        .prepare(`
          SELECT
            dataset_version_id,
            publication_status,
            published_at,
            published_from_refresh_run_id,
            source_cutoff_at,
            staleness_deadline_at,
            relationship_snapshot,
            is_current
          FROM dataset_refresh_published_versions
          ORDER BY published_at DESC
        `)
        .all()
        .map((row) => ({
          ...mapPublishedRowToRecord(row),
          relationshipSnapshot: resolvePublishedSnapshot(row)
        }))
        .map(cloneRecord);
    },
    markCurrentDatasetAsLastKnownGood() {
      const currentRow = getCurrentPublishedRowOrThrow();

      db.transaction(() => {
        db.prepare(`
          UPDATE dataset_refresh_published_versions
          SET publication_status = ?
          WHERE dataset_version_id != ?
        `).run(PUBLISHED_DATASET_STATUSES.SUPERSEDED, currentRow.dataset_version_id);

        db.prepare(`
          UPDATE dataset_refresh_published_versions
          SET publication_status = ?, is_current = 1
          WHERE dataset_version_id = ?
        `).run(PUBLISHED_DATASET_STATUSES.LAST_KNOWN_GOOD, currentRow.dataset_version_id);
      })();

      return this.getCurrentDatasetOrThrow();
    },
    publishCandidate({
      candidateVersionId,
      candidateRelationshipSnapshot,
      datasetVersionId,
      publishedAt,
      publishedFromRefreshRunId,
      sourceCutoffAt
    }) {
      const candidateExists = Boolean(selectCandidateExistsStatement.get(candidateVersionId));
      if (!candidateExists) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      const relationshipSnapshot = Array.isArray(candidateRelationshipSnapshot)
        ? candidateRelationshipSnapshot
        : (this.getCandidateVersion(candidateVersionId)?.relationshipSnapshot ?? []);

      const publishedDataset = {
        ...createPublishedDatasetVersion({
          datasetVersionId,
          publicationStatus: PUBLISHED_DATASET_STATUSES.ACTIVE,
          publishedAt,
          publishedFromRefreshRunId,
          sourceCutoffAt,
          stalenessDeadlineAt: new Date(
            Date.parse(publishedAt) + (maxDatasetStalenessHours * 60 * 60 * 1000)
          ).toISOString()
        }),
        relationshipSnapshot
      };

      db.transaction(() => {
        db.prepare(`
          UPDATE dataset_refresh_published_versions
          SET publication_status = ?, is_current = 0
        `).run(PUBLISHED_DATASET_STATUSES.SUPERSEDED);

        if (!persistRelationshipSnapshots) {
          publishedSnapshotsById.clear();
        }

        insertOrUpdatePublishedDataset({
          isCurrent: true,
          publishedDataset
        });
      })();

      candidateSnapshotsById.delete(candidateVersionId);

      return publishedDataset;
    },
    seedPublishedDataset(input) {
      const publishedDataset = {
        ...createPublishedDatasetVersion({
          ...input,
          publicationStatus: input.publicationStatus ?? PUBLISHED_DATASET_STATUSES.ACTIVE
        }),
        relationshipSnapshot: structuredClone(input.relationshipSnapshot ?? [])
      };

      db.transaction(() => {
        if (publishedDataset.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
          db.prepare(`
            UPDATE dataset_refresh_published_versions
            SET publication_status = ?, is_current = 0
          `).run(PUBLISHED_DATASET_STATUSES.SUPERSEDED);
        }

        insertOrUpdatePublishedDataset({
          isCurrent: publishedDataset.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE,
          publishedDataset
        });
      })();

      return cloneRecord(this.getDatasetById(publishedDataset.datasetVersionId));
    },
    updateCandidateVersion(candidateVersionId, changes) {
      const current = this.getCandidateVersion(candidateVersionId);
      if (!current) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      const relationshipSnapshot = structuredClone(
        changes.relationshipSnapshot ?? current.relationshipSnapshot
      );
      const next = createCandidateDatasetVersion({
        ...current,
        ...changes,
        candidateVersionId
      });

      db.prepare(`
        UPDATE dataset_refresh_candidate_versions
        SET
          applied_at = ?,
          change_record_count = ?,
          integrity_status = ?,
          refresh_run_id = ?,
          source_window_end_at = ?,
          source_window_start_at = ?,
          validation_status = ?,
          relationship_snapshot = ?
        WHERE candidate_version_id = ?
      `).run(
        next.appliedAt,
        next.changeRecordCount,
        next.integrityStatus,
        next.refreshRunId,
        next.sourceWindowEndAt,
        next.sourceWindowStartAt,
        next.validationStatus,
        serializeSnapshotForStorage(relationshipSnapshot),
        candidateVersionId
      );
      candidateSnapshotsById.set(candidateVersionId, normalizeSnapshot(relationshipSnapshot));

      return cloneRecord(this.getCandidateVersion(candidateVersionId));
    },
    updatePublishedDataset(datasetVersionId, changes) {
      const currentRow = selectPublishedByIdStatement.get(datasetVersionId);
      if (!currentRow) {
        throw new ApiError({
          errorCode: 'active_validation_dataset_not_found',
          message: `No published validation dataset exists for ${datasetVersionId}.`,
          status: 404
        });
      }

      const current = {
        ...mapPublishedRowToRecord(currentRow),
        relationshipSnapshot: resolvePublishedSnapshot(currentRow)
      };
      const relationshipSnapshot = structuredClone(
        changes.relationshipSnapshot ?? current.relationshipSnapshot
      );
      const next = createPublishedDatasetVersion({
        ...current,
        ...changes,
        datasetVersionId
      });
      let isCurrent = currentRow.is_current === 1;

      db.transaction(() => {
        if (next.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
          db.prepare(`
            UPDATE dataset_refresh_published_versions
            SET publication_status = ?, is_current = 0
            WHERE dataset_version_id != ?
          `).run(PUBLISHED_DATASET_STATUSES.SUPERSEDED, datasetVersionId);
          isCurrent = true;
        }

        insertOrUpdatePublishedDataset({
          isCurrent,
          publishedDataset: {
            ...next,
            relationshipSnapshot
          }
        });
      })();

      return cloneRecord(this.getDatasetById(datasetVersionId));
    }
  };
}

function createInMemoryDatasetVersionRepository({ clock, maxDatasetStalenessHours }) {
  const candidateVersions = new Map();
  const publishedDatasets = new Map();
  let activeDatasetVersionId = null;

  function getPublishedDatasetOrThrow(datasetVersionId) {
    const publishedDataset = publishedDatasets.get(datasetVersionId);
    if (!publishedDataset) {
      throw new ApiError({
        errorCode: 'active_validation_dataset_not_found',
        message: `No published validation dataset exists for ${datasetVersionId}.`,
        status: 404
      });
    }

    return publishedDataset;
  }

  function markAllPublishedDatasets(status) {
    publishedDatasets.forEach((publishedDataset, datasetVersionId) => {
      publishedDatasets.set(datasetVersionId, {
        ...publishedDataset,
        publicationStatus:
          datasetVersionId === activeDatasetVersionId
            ? status
            : PUBLISHED_DATASET_STATUSES.SUPERSEDED
      });
    });
  }

  const initialDataset = createInitialDataset(clock, maxDatasetStalenessHours);
  publishedDatasets.set(initialDataset.datasetVersionId, initialDataset);
  activeDatasetVersionId = initialDataset.datasetVersionId;

  return {
    createCandidateVersion(input) {
      const candidateVersion = createCandidateDatasetVersion(input);
      candidateVersions.set(candidateVersion.candidateVersionId, {
        ...candidateVersion,
        relationshipSnapshot: structuredClone(input.relationshipSnapshot ?? [])
      });
      return cloneRecord(candidateVersions.get(candidateVersion.candidateVersionId));
    },
    getCandidateVersion(candidateVersionId) {
      const candidateVersion = candidateVersions.get(candidateVersionId);
      return cloneRecord(candidateVersion ?? null);
    },
    getCurrentDataset() {
      return cloneRecord(getPublishedDatasetOrThrow(activeDatasetVersionId));
    },
    getCurrentDatasetOrThrow() {
      return cloneRecord(getPublishedDatasetOrThrow(activeDatasetVersionId));
    },
    getDatasetById(datasetVersionId) {
      return cloneRecord(getPublishedDatasetOrThrow(datasetVersionId));
    },
    listPublishedDatasets() {
      return Array.from(publishedDatasets.values()).map(cloneRecord);
    },
    markCurrentDatasetAsLastKnownGood() {
      markAllPublishedDatasets(PUBLISHED_DATASET_STATUSES.LAST_KNOWN_GOOD);
      return this.getCurrentDatasetOrThrow();
    },
    publishCandidate({
      candidateRelationshipSnapshot,
      candidateVersionId,
      datasetVersionId,
      publishedAt,
      publishedFromRefreshRunId,
      sourceCutoffAt
    }) {
      const candidateVersion = candidateVersions.get(candidateVersionId);
      if (!candidateVersion) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      publishedDatasets.forEach((publishedDataset, storedDatasetVersionId) => {
        publishedDatasets.set(storedDatasetVersionId, {
          ...publishedDataset,
          publicationStatus: PUBLISHED_DATASET_STATUSES.SUPERSEDED
        });
      });

      const relationshipSnapshot = Array.isArray(candidateRelationshipSnapshot)
        ? candidateRelationshipSnapshot
        : candidateVersion.relationshipSnapshot;

      const publishedDataset = {
        ...createPublishedDatasetVersion({
          datasetVersionId,
          publicationStatus: PUBLISHED_DATASET_STATUSES.ACTIVE,
          publishedAt,
          publishedFromRefreshRunId,
          sourceCutoffAt,
          stalenessDeadlineAt: new Date(
            Date.parse(publishedAt) + (maxDatasetStalenessHours * 60 * 60 * 1000)
          ).toISOString()
        }),
        relationshipSnapshot: structuredClone(relationshipSnapshot)
      };

      publishedDatasets.set(datasetVersionId, publishedDataset);
      activeDatasetVersionId = datasetVersionId;

      return cloneRecord(publishedDataset);
    },
    seedPublishedDataset(input) {
      const publishedDataset = {
        ...createPublishedDatasetVersion({
          ...input,
          publicationStatus: input.publicationStatus ?? PUBLISHED_DATASET_STATUSES.ACTIVE
        }),
        relationshipSnapshot: structuredClone(input.relationshipSnapshot ?? [])
      };

      if (publishedDataset.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
        publishedDatasets.forEach((existingDataset, datasetVersionId) => {
          publishedDatasets.set(datasetVersionId, {
            ...existingDataset,
            publicationStatus: PUBLISHED_DATASET_STATUSES.SUPERSEDED
          });
        });
        activeDatasetVersionId = publishedDataset.datasetVersionId;
      }

      publishedDatasets.set(publishedDataset.datasetVersionId, publishedDataset);
      return cloneRecord(publishedDataset);
    },
    updateCandidateVersion(candidateVersionId, changes) {
      const current = candidateVersions.get(candidateVersionId);
      if (!current) {
        throw new ApiError({
          errorCode: 'candidate_dataset_not_found',
          message: `No candidate dataset exists for ${candidateVersionId}.`,
          status: 404
        });
      }

      const next = createCandidateDatasetVersion({
        ...current,
        ...changes,
        candidateVersionId
      });
      candidateVersions.set(candidateVersionId, {
        ...next,
        relationshipSnapshot: structuredClone(changes.relationshipSnapshot ?? current.relationshipSnapshot)
      });
      return cloneRecord(candidateVersions.get(candidateVersionId));
    },
    updatePublishedDataset(datasetVersionId, changes) {
      const current = getPublishedDatasetOrThrow(datasetVersionId);
      const next = {
        ...createPublishedDatasetVersion({
          ...current,
          ...changes,
          datasetVersionId
        }),
        relationshipSnapshot: structuredClone(changes.relationshipSnapshot ?? current.relationshipSnapshot)
      };
      publishedDatasets.set(datasetVersionId, next);
      if (next.publicationStatus === PUBLISHED_DATASET_STATUSES.ACTIVE) {
        activeDatasetVersionId = datasetVersionId;
      }
      return cloneRecord(next);
    }
  };
}

/**
 * Create the dataset-version repository abstraction.
 * @param {{
 *   clock: { now: () => Date },
 *   db?: import('better-sqlite3').Database,
 *   loadCurrentRelationshipSnapshot?: () => Array<Record<string, unknown>>,
 *   maxDatasetStalenessHours: number
 *   persistRelationshipSnapshots?: boolean
 * }} options
 */
export function createDatasetVersionRepository({
  clock,
  db,
  loadCurrentRelationshipSnapshot,
  maxDatasetStalenessHours,
  persistRelationshipSnapshots = true
}) {
  if (db) {
    return createSqliteBackedDatasetVersionRepository({
      clock,
      db,
      loadCurrentRelationshipSnapshot,
      maxDatasetStalenessHours,
      persistRelationshipSnapshots
    });
  }

  return createInMemoryDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours
  });
}
