/* Purpose: Prune old dataset refresh snapshots to prevent SQLite database bloat. */

/**
 * Create a dataset snapshot pruning service for UC-38.
 * Removes old relationship_snapshot blobs from the SQLite database
 * to prevent unbounded storage growth while preserving audit metadata.
 *
 * @param {{
 *   db: Database.Database,
 *   clock?: { now: () => Date },
 *   logger?: { info?: (...args: unknown[]) => void, warn?: (...args: unknown[]) => void, error?: (...args: unknown[]) => void }
 * }} options
 * @returns {{
 *   prune: (options?: { maxCandidateAgeHours?: number, maxPublishedAgeHours?: number }) => Promise<{ candidatesPruned: number, publishedPruned: number, reclaimedBytes: number, errorsDuringCleanup?: string[] }>
 * }}
 */
export function createSnapshotPruningService({ db, clock = { now: () => new Date() }, logger = console }) {
  function noop() {}

  const infoLogger = typeof logger.info === 'function' ? logger.info.bind(logger) : noop;
  const warnLogger = typeof logger.warn === 'function' ? logger.warn.bind(logger) : noop;
  const errorLogger = typeof logger.error === 'function' ? logger.error.bind(logger) : noop;

  function logInfo(message, details = '') {
    const timestamp = clock.now().toISOString();
    infoLogger(`[${timestamp}] [PRUNE] ${message}`, details);
  }

  function logWarn(message, details = '') {
    const timestamp = clock.now().toISOString();
    warnLogger(`[${timestamp}] [PRUNE] ⚠️  ${message}`, details);
  }

  function logError(message, details = '') {
    const timestamp = clock.now().toISOString();
    errorLogger(`[${timestamp}] [PRUNE] ❌ ${message}`, details);
  }

  /**
   * Get database page size and calculate current size in bytes.
   */
  function getDatabaseStats() {
    try {
      const pageSizeStmt = db.prepare('PRAGMA page_size');
      const pageCountStmt = db.prepare('PRAGMA page_count');
      const freelistStmt = db.prepare('PRAGMA freelist_count');

      const { page_size: pageSize } = pageSizeStmt.get();
      const { page_count: pageCount } = pageCountStmt.get();
      const { freelist_count: freelistCount } = freelistStmt.get();

      const totalBytes = pageSize * pageCount;
      const usedBytes = pageSize * (pageCount - freelistCount);

      return { pageSize, pageCount, freelistCount, totalBytes, usedBytes };
    } catch (error) {
      logError('Failed to read database stats', {
        error: error instanceof Error ? error.message : String(error)
      });
      return { pageSize: 4096, pageCount: 0, freelistCount: 0, totalBytes: 0, usedBytes: 0 };
    }
  }

  /**
   * Get candidate version snapshots size before pruning.
   */
  function getCandidateSnapshotStats() {
    try {
      const stmt = db.prepare(`
        SELECT 
          COUNT(*) as total_rows,
          SUM(LENGTH(relationship_snapshot)) as total_bytes
        FROM dataset_refresh_candidate_versions
      `);
      const result = stmt.get();
      return {
        totalRows: result.total_rows || 0,
        totalBytes: result.total_bytes || 0
      };
    } catch {
      return { totalRows: 0, totalBytes: 0 };
    }
  }

  /**
   * Get published version snapshots size before pruning.
   */
  function getPublishedSnapshotStats() {
    try {
      const stmt = db.prepare(`
        SELECT 
          COUNT(*) as total_rows,
          SUM(LENGTH(relationship_snapshot)) as total_bytes
        FROM dataset_refresh_published_versions
      `);
      const result = stmt.get();
      return {
        totalRows: result.total_rows || 0,
        totalBytes: result.total_bytes || 0
      };
    } catch {
      return { totalRows: 0, totalBytes: 0 };
    }
  }

  /**
   * Format bytes to human-readable size.
   */
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  return {
    /**
     * Prune old snapshots from the database.
     * @param {{
     *   maxCandidateAgeHours?: number,
     *   maxPublishedAgeHours?: number
     * }} options
     */
    async prune(options = {}) {
      const maxCandidateAgeHours = options.maxCandidateAgeHours ?? 168; // 7 days default
      const maxPublishedAgeHours = options.maxPublishedAgeHours ?? 336; // 14 days default

      logInfo('Starting snapshot pruning cycle', {
        maxCandidateAgeHours,
        maxPublishedAgeHours
      });

      const dbStatsBefore = getDatabaseStats();
      const candidateStatsBefore = getCandidateSnapshotStats();
      const publishedStatsBefore = getPublishedSnapshotStats();

      logInfo('Database status before pruning', {
        databasePages: dbStatsBefore.pageCount.toLocaleString(),
        databaseSize: formatBytes(dbStatsBefore.usedBytes),
        candidateSnapshots: `${candidateStatsBefore.totalRows} rows (${formatBytes(candidateStatsBefore.totalBytes)})`,
        publishedSnapshots: `${publishedStatsBefore.totalRows} rows (${formatBytes(publishedStatsBefore.totalBytes)})`
      });

      const errors = [];
      let candidatesPruned = 0;
      let publishedPruned = 0;

      try {
        // Prune old candidate versions that haven't been applied
        const candidateCutoffTime = new Date(Date.now() - maxCandidateAgeHours * 60 * 60 * 1000).toISOString();

        logInfo('Pruning old candidate versions', {
          cutoffTime: candidateCutoffTime,
          ageThresholdHours: maxCandidateAgeHours
        });

        const deleteCandidatesStmt = db.prepare(`
          DELETE FROM dataset_refresh_candidate_versions 
          WHERE applied_at IS NULL 
            AND source_window_start_at < ?
        `);

        const candidatesResult = deleteCandidatesStmt.run(candidateCutoffTime);
        candidatesPruned = candidatesResult.changes;

        if (candidatesPruned > 0) {
          logInfo('Pruned candidate versions', {
            count: candidatesPruned,
            cutoffTime: candidateCutoffTime
          });
        } else {
          logInfo('No candidate versions to prune');
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`Candidate pruning failed: ${errorMsg}`);
        logError('Failed to prune candidate versions', { error: errorMsg });
      }

      try {
        // Prune old published versions that are not currently active
        const publishedCutoffTime = new Date(Date.now() - maxPublishedAgeHours * 60 * 60 * 1000).toISOString();

        logInfo('Pruning old published versions', {
          cutoffTime: publishedCutoffTime,
          ageThresholdHours: maxPublishedAgeHours
        });

        const deletePublishedStmt = db.prepare(`
          DELETE FROM dataset_refresh_published_versions 
          WHERE published_at < ? 
            AND is_current = 0
            AND publication_status != 'active'
        `);

        const publishedResult = deletePublishedStmt.run(publishedCutoffTime);
        publishedPruned = publishedResult.changes;

        if (publishedPruned > 0) {
          logInfo('Pruned published versions', {
            count: publishedPruned,
            cutoffTime: publishedCutoffTime
          });
        } else {
          logInfo('No published versions to prune');
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`Published pruning failed: ${errorMsg}`);
        logError('Failed to prune published versions', { error: errorMsg });
      }

      let reclaimedBytes = 0;

      try {
        // Run VACUUM to reclaim freed space
        logInfo('Running VACUUM to reclaim freed storage space...');
        const vacuumStart = Date.now();

        db.exec('VACUUM;');

        const vacuumDuration = Date.now() - vacuumStart;
        logInfo('VACUUM completed', { durationMs: vacuumDuration });
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        errors.push(`VACUUM failed: ${errorMsg}`);
        logWarn('VACUUM operation failed (pruning may still have succeeded)', { error: errorMsg });
      }

      // Get database stats after pruning
      const dbStatsAfter = getDatabaseStats();
      const candidateStatsAfter = getCandidateSnapshotStats();
      const publishedStatsAfter = getPublishedSnapshotStats();

      reclaimedBytes = (dbStatsBefore.usedBytes || 0) - (dbStatsAfter.usedBytes || 0);

      logInfo('Snapshot pruning cycle completed', {
        candidatesDeleted: candidatesPruned,
        publishedDeleted: publishedPruned,
        totalRowsDeleted: candidatesPruned + publishedPruned
      });

      logInfo('Database status after pruning', {
        databasePages: dbStatsAfter.pageCount.toLocaleString(),
        databaseSize: formatBytes(dbStatsAfter.usedBytes),
        candidateSnapshots: `${candidateStatsAfter.totalRows} rows (${formatBytes(candidateStatsAfter.totalBytes)})`,
        publishedSnapshots: `${publishedStatsAfter.totalRows} rows (${formatBytes(publishedStatsAfter.totalBytes)})`
      });

      if (reclaimedBytes > 0) {
        logInfo('Storage reclaimed', {
          reclaimedBytes: formatBytes(reclaimedBytes),
          percentageReclaimed: `${((reclaimedBytes / (dbStatsBefore.usedBytes || 1)) * 100).toFixed(2)}%`
        });
      } else if (dbStatsAfter.totalBytes < dbStatsBefore.totalBytes) {
        logInfo('Database compacted (additional space may be freed on next operation)');
      }

      if (errors.length > 0) {
        logWarn('Pruning completed with errors', {
          errorCount: errors.length,
          errors: errors
        });
      }

      return {
        candidatesPruned,
        publishedPruned,
        reclaimedBytes,
        ...(errors.length > 0 && { errorsDuringCleanup: errors })
      };
    }
  };
}
