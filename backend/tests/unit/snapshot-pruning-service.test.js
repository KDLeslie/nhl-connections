/* Purpose: Close UC-38 snapshot pruning service coverage gaps with deterministic unit tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createSnapshotPruningService } from '../../src/services/datasetRefresh/snapshotPruningService.js';

function createCapturedLogger() {
  const info = [];
  const warn = [];
  const error = [];

  return {
    error,
    info,
    logger: {
      error(message, details) {
        error.push({ details, message });
      },
      info(message, details) {
        info.push({ details, message });
      },
      warn(message, details) {
        warn.push({ details, message });
      }
    },
    warn
  };
}

function hasMessage(entries, messageSubstring) {
  return entries.some((entry) => String(entry.message).includes(messageSubstring));
}

function insertRefreshRun(db, refreshRunId = 'refresh-run-1') {
  db.prepare(`
    INSERT INTO dataset_refresh_runs (
      refresh_run_id,
      active_dataset_state_after_run,
      active_dataset_version_after_run,
      actual_start_at,
      completed_at,
      failure_reason,
      publication_changed,
      publication_outcome_reason,
      run_status,
      scheduled_start_at,
      source_cutoff_at,
      trigger_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    refreshRunId,
    'active',
    'dataset-bootstrap',
    '2026-03-10T12:00:00.000Z',
    '2026-03-10T12:05:00.000Z',
    null,
    0,
    null,
    'published',
    '2026-03-10T12:00:00.000Z',
    '2026-03-10T12:00:00.000Z',
    'scheduled_daily'
  );
}

function insertCandidateVersion(db, {
  appliedAt = null,
  candidateVersionId,
  refreshRunId = 'refresh-run-1',
  sourceWindowStartAt
}) {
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
    candidateVersionId,
    appliedAt,
    1,
    'passed',
    refreshRunId,
    '2026-03-20T12:00:00.000Z',
    sourceWindowStartAt,
    'validated',
    '[{"relationshipId":"r1"}]'
  );
}

function insertPublishedVersion(db, {
  datasetVersionId,
  isCurrent = 0,
  publicationStatus,
  publishedAt
}) {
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
  `).run(
    datasetVersionId,
    publicationStatus,
    publishedAt,
    'refresh-run-1',
    publishedAt,
    '2026-04-01T00:00:00.000Z',
    '[{"relationshipId":"r1"}]',
    isCurrent
  );
}

function createStatsDrivenDb({
  candidateDeleteChanges = 0,
  publishedDeleteChanges = 0,
  statsSequence
}) {
  let statsReadIndex = 0;
  let activeStats = statsSequence[0];

  function nextStats() {
    return statsSequence[Math.min(statsReadIndex, statsSequence.length - 1)];
  }

  return {
    exec(sql) {
      assert.equal(sql, 'VACUUM;');
    },
    prepare(sql) {
      const normalizedSql = sql.replace(/\s+/g, ' ').trim();

      if (normalizedSql === 'PRAGMA page_size') {
        return {
          get() {
            activeStats = nextStats();
            return { page_size: activeStats.pageSize };
          }
        };
      }

      if (normalizedSql === 'PRAGMA page_count') {
        return {
          get() {
            return { page_count: activeStats.pageCount };
          }
        };
      }

      if (normalizedSql === 'PRAGMA freelist_count') {
        return {
          get() {
            const currentFreelistCount = activeStats.freelistCount;
            statsReadIndex += 1;
            return { freelist_count: currentFreelistCount };
          }
        };
      }

      if (
        normalizedSql.includes('COUNT(*) as total_rows') &&
        normalizedSql.includes('FROM dataset_refresh_candidate_versions')
      ) {
        return {
          get() {
            return { total_bytes: 0, total_rows: 0 };
          }
        };
      }

      if (
        normalizedSql.includes('COUNT(*) as total_rows') &&
        normalizedSql.includes('FROM dataset_refresh_published_versions')
      ) {
        return {
          get() {
            return { total_bytes: 0, total_rows: 0 };
          }
        };
      }

      if (normalizedSql.startsWith('DELETE FROM dataset_refresh_candidate_versions')) {
        return {
          run() {
            return { changes: candidateDeleteChanges };
          }
        };
      }

      if (normalizedSql.startsWith('DELETE FROM dataset_refresh_published_versions')) {
        return {
          run() {
            return { changes: publishedDeleteChanges };
          }
        };
      }

      throw new Error(`Unexpected SQL in test DB double: ${normalizedSql}`);
    }
  };
}

test('prune removes only eligible candidate/published snapshots and keeps protected rows', async () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  try {
    insertRefreshRun(db);

    insertCandidateVersion(db, {
      candidateVersionId: 'candidate-old-unapplied',
      sourceWindowStartAt: '2000-01-01T00:00:00.000Z'
    });
    insertCandidateVersion(db, {
      candidateVersionId: 'candidate-recent-unapplied',
      sourceWindowStartAt: '2999-01-01T00:00:00.000Z'
    });
    insertCandidateVersion(db, {
      appliedAt: '2026-03-20T11:40:00.000Z',
      candidateVersionId: 'candidate-old-applied',
      sourceWindowStartAt: '2000-01-01T00:00:00.000Z'
    });

    insertPublishedVersion(db, {
      datasetVersionId: 'published-old-prunable',
      isCurrent: 0,
      publicationStatus: 'superseded',
      publishedAt: '2000-01-01T00:00:00.000Z'
    });
    insertPublishedVersion(db, {
      datasetVersionId: 'published-old-active-status',
      isCurrent: 0,
      publicationStatus: 'active',
      publishedAt: '2000-01-01T00:00:00.000Z'
    });
    insertPublishedVersion(db, {
      datasetVersionId: 'published-old-current',
      isCurrent: 1,
      publicationStatus: 'active',
      publishedAt: '2000-01-01T00:00:00.000Z'
    });
    insertPublishedVersion(db, {
      datasetVersionId: 'published-recent-superseded',
      isCurrent: 0,
      publicationStatus: 'superseded',
      publishedAt: '2999-01-01T00:00:00.000Z'
    });

    const { info, logger } = createCapturedLogger();
    const service = createSnapshotPruningService({
      db,
      clock: {
        now: () => new Date('2026-03-20T12:00:00.000Z')
      },
      logger
    });

    const result = await service.prune({
      maxCandidateAgeHours: 24,
      maxPublishedAgeHours: 24
    });

    assert.equal(result.candidatesPruned, 1);
    assert.equal(result.publishedPruned, 1);
    assert.equal(typeof result.reclaimedBytes, 'number');
    assert.equal(result.errorsDuringCleanup, undefined);
    assert.equal(hasMessage(info, 'Pruned candidate versions'), true);
    assert.equal(hasMessage(info, 'Pruned published versions'), true);

    const remainingCandidateIds = db
      .prepare(`
        SELECT candidate_version_id
        FROM dataset_refresh_candidate_versions
        ORDER BY candidate_version_id ASC
      `)
      .all()
      .map((row) => row.candidate_version_id);
    assert.deepEqual(remainingCandidateIds, [
      'candidate-old-applied',
      'candidate-recent-unapplied'
    ]);

    const remainingPublishedIds = db
      .prepare(`
        SELECT dataset_version_id
        FROM dataset_refresh_published_versions
        ORDER BY dataset_version_id ASC
      `)
      .all()
      .map((row) => row.dataset_version_id);
    assert.deepEqual(remainingPublishedIds, [
      'published-old-active-status',
      'published-old-current',
      'published-recent-superseded'
    ]);
  } finally {
    db.close();
  }
});

test('prune uses default thresholds and reports no-op pruning when nothing is eligible', async () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  try {
    const { info, logger } = createCapturedLogger();
    const service = createSnapshotPruningService({
      db,
      clock: {
        now: () => new Date('2026-03-20T12:00:00.000Z')
      },
      logger
    });

    const result = await service.prune();

    assert.equal(result.candidatesPruned, 0);
    assert.equal(result.publishedPruned, 0);
    assert.equal(result.errorsDuringCleanup, undefined);
    assert.equal(hasMessage(info, 'No candidate versions to prune'), true);
    assert.equal(hasMessage(info, 'No published versions to prune'), true);

    const startLog = info.find((entry) =>
      String(entry.message).includes('Starting snapshot pruning cycle')
    );
    assert.equal(startLog.details.maxCandidateAgeHours, 168);
    assert.equal(startLog.details.maxPublishedAgeHours, 336);
  } finally {
    db.close();
  }
});

test('prune tolerates cleanup failures and surfaces aggregated errors', async () => {
  const { error, logger, warn } = createCapturedLogger();
  const failingDb = {
    exec() {
      throw new Error('vacuum failed');
    },
    prepare() {
      throw new Error('prepare failed');
    }
  };
  const service = createSnapshotPruningService({
    db: failingDb,
    clock: {
      now: () => new Date('2026-03-20T12:00:00.000Z')
    },
    logger
  });

  const result = await service.prune({
    maxCandidateAgeHours: 24,
    maxPublishedAgeHours: 24
  });

  assert.equal(result.candidatesPruned, 0);
  assert.equal(result.publishedPruned, 0);
  assert.equal(result.reclaimedBytes, 0);
  assert.deepEqual(result.errorsDuringCleanup, [
    'Candidate pruning failed: prepare failed',
    'Published pruning failed: prepare failed',
    'VACUUM failed: vacuum failed'
  ]);
  assert.equal(hasMessage(error, 'Failed to read database stats'), true);
  assert.equal(hasMessage(error, 'Failed to prune candidate versions'), true);
  assert.equal(hasMessage(error, 'Failed to prune published versions'), true);
  assert.equal(hasMessage(warn, 'Pruning completed with errors'), true);
});

test('prune reports reclaimed storage when used bytes decrease', async () => {
  const { info, logger } = createCapturedLogger();
  const service = createSnapshotPruningService({
    db: createStatsDrivenDb({
      statsSequence: [
        { freelistCount: 0, pageCount: 20, pageSize: 1024 },
        { freelistCount: 0, pageCount: 10, pageSize: 1024 }
      ]
    }),
    clock: {
      now: () => new Date('2026-03-20T12:00:00.000Z')
    },
    logger
  });

  const result = await service.prune({
    maxCandidateAgeHours: 24,
    maxPublishedAgeHours: 24
  });

  assert.equal(result.reclaimedBytes, 10240);
  assert.equal(hasMessage(info, 'Storage reclaimed'), true);
});

test('prune reports compaction when total bytes shrink without used-byte reclamation', async () => {
  const { info, logger } = createCapturedLogger();
  const service = createSnapshotPruningService({
    db: createStatsDrivenDb({
      statsSequence: [
        { freelistCount: 2, pageCount: 4, pageSize: 1024 },
        { freelistCount: 1, pageCount: 3, pageSize: 1024 }
      ]
    }),
    clock: {
      now: () => new Date('2026-03-20T12:00:00.000Z')
    },
    logger
  });

  const result = await service.prune({
    maxCandidateAgeHours: 24,
    maxPublishedAgeHours: 24
  });

  assert.equal(result.reclaimedBytes, 0);
  assert.equal(
    hasMessage(info, 'Database compacted (additional space may be freed on next operation)'),
    true
  );
});

test('prune stringifies non-Error cleanup failures and uses percentage fallback denominator', async () => {
  const { logger, warn } = createCapturedLogger();
  let freelistGetCalls = 0;
  const nonErrorFailingDb = {
    exec() {
      throw 'vacuum-string-failure';
    },
    prepare(sql) {
      const normalizedSql = sql.replace(/\s+/g, ' ').trim();

      if (normalizedSql === 'PRAGMA page_size') {
        return {
          get() {
            return { page_size: 1024 };
          }
        };
      }

      if (normalizedSql === 'PRAGMA page_count') {
        return {
          get() {
            return { page_count: 0 };
          }
        };
      }

      if (normalizedSql === 'PRAGMA freelist_count') {
        return {
          get() {
            freelistGetCalls += 1;
            return { freelist_count: freelistGetCalls === 1 ? 0 : 1 };
          }
        };
      }

      if (
        normalizedSql.includes('COUNT(*) as total_rows') &&
        normalizedSql.includes('FROM dataset_refresh_candidate_versions')
      ) {
        return {
          get() {
            return { total_bytes: 0, total_rows: 0 };
          }
        };
      }

      if (
        normalizedSql.includes('COUNT(*) as total_rows') &&
        normalizedSql.includes('FROM dataset_refresh_published_versions')
      ) {
        return {
          get() {
            return { total_bytes: 0, total_rows: 0 };
          }
        };
      }

      if (normalizedSql.startsWith('DELETE FROM dataset_refresh_candidate_versions')) {
        return {
          run() {
            throw 'candidate-delete-failure';
          }
        };
      }

      if (normalizedSql.startsWith('DELETE FROM dataset_refresh_published_versions')) {
        return {
          run() {
            throw 'published-delete-failure';
          }
        };
      }

      throw new Error(`Unexpected SQL in nonErrorFailingDb: ${normalizedSql}`);
    }
  };
  const service = createSnapshotPruningService({
    db: nonErrorFailingDb,
    clock: {
      now: () => new Date('2026-03-20T12:00:00.000Z')
    },
    logger
  });

  const result = await service.prune({
    maxCandidateAgeHours: 24,
    maxPublishedAgeHours: 24
  });

  assert.equal(result.reclaimedBytes, 1024);
  assert.equal(Array.isArray(result.errorsDuringCleanup), true);
  assert.deepEqual(result.errorsDuringCleanup, [
    'Candidate pruning failed: candidate-delete-failure',
    'Published pruning failed: published-delete-failure',
    'VACUUM failed: vacuum-string-failure'
  ]);
  assert.equal(
    warn.some((entry) => String(entry.message).includes('Pruning completed with errors')),
    true
  );
});

test('prune tolerates missing logger warn/error methods while stats collection fails with non-Error values', async () => {
  const service = createSnapshotPruningService({
    db: {
      exec() {
        throw 'vacuum-non-error';
      },
      prepare() {
        throw 'stats-non-error';
      }
    },
    clock: {
      now: () => new Date('2026-03-20T12:00:00.000Z')
    },
    logger: {
      info() {}
    }
  });

  const result = await service.prune({
    maxCandidateAgeHours: 24,
    maxPublishedAgeHours: 24
  });

  assert.equal(result.candidatesPruned, 0);
  assert.equal(result.publishedPruned, 0);
  assert.deepEqual(result.errorsDuringCleanup, [
    'Candidate pruning failed: stats-non-error',
    'Published pruning failed: stats-non-error',
    'VACUUM failed: vacuum-non-error'
  ]);
});

test('prune supports logger objects without info handlers (info fallback no-op)', async () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  try {
    const service = createSnapshotPruningService({
      db,
      clock: {
        now: () => new Date('2026-03-23T12:00:00.000Z')
      },
      logger: {
        warn() {},
        error() {}
      }
    });

    const result = await service.prune({
      maxCandidateAgeHours: 24,
      maxPublishedAgeHours: 24
    });

    assert.equal(result.candidatesPruned, 0);
    assert.equal(result.publishedPruned, 0);
    assert.equal(result.errorsDuringCleanup, undefined);
  } finally {
    db.close();
  }
});

test('prune supports default clock fallback when no clock override is provided', async () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  try {
    const service = createSnapshotPruningService({
      db,
      logger: {
        error() {},
        info() {},
        warn() {}
      }
    });

    const result = await service.prune({
      maxCandidateAgeHours: 24,
      maxPublishedAgeHours: 24
    });

    assert.equal(result.candidatesPruned, 0);
    assert.equal(result.publishedPruned, 0);
  } finally {
    db.close();
  }
});
