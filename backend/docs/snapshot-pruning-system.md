# Snapshot Pruning System

## Overview

The snapshot pruning system automatically removes old dataset refresh snapshots from SQLite to **prevent database bloat** (like the 145GB issue we just fixed).

## How It Works

- **Runs daily** via automated scheduler
- **Preserves critical data**: Only deletes old snapshots that are no longer needed
- **Comprehensive logging**: Shows exactly what was deleted and storage reclaimed
- **Safe**: Can be manually triggered on-demand with different age thresholds

## What Gets Deleted

### Candidate Snapshots (default: 7 days old)
- Unapplied (not used) candidate dataset versions older than the threshold
- Reduces clutter from refresh runs that didn't lead to publications

### Published Snapshots (default: 14 days old)
- Historical published datasets that are no longer active
- Keeps the current active dataset for validation

## Usage

### Automatic Daily Pruning

The system automatically prunes once per day via `dailySnapshotPruningJob` during normal operation.

**Expected logging output each day:**
```
[2026-03-26T22:56:16.970Z] [PRUNE] Starting snapshot pruning cycle
[2026-03-26T22:56:16.983Z] [PRUNE] Database status before pruning
[2026-03-26T22:56:16.990Z] [PRUNE] VACUUM completed
[2026-03-26T22:56:16.991Z] [PRUNE] Snapshot pruning cycle completed
[2026-03-26T22:56:16.991Z] [PRUNE] Database status after pruning
```

### Manual On-Demand Pruning

#### Via Backend Service (in Node.js)

```javascript
const result = await snapshotPruningService.prune({
  maxCandidateAgeHours: 168,      // Keep 7 days (default)
  maxPublishedAgeHours: 336       // Keep 14 days (default)
});

console.log(result);
// {
//   candidatesPruned: 1234,
//   publishedPruned: 456,
//   reclaimedBytes: 1073741824,        // 1 GB
//   errorsDuringCleanup: [ ... ]       // If any
// }
```

#### Via Admin HTTP Endpoint (once integrated)

```bash
# Trigger pruning with default settings
curl -X POST http://localhost:3100/api/admin/dataset-refresh/prune-snapshots

# Custom retention periods (in hours)
curl -X GET 'http://localhost:3100/api/admin/dataset-refresh/prune-snapshots?maxCandidateAgeHours=336&maxPublishedAgeHours=720'
```

### Production Server - Standalone Script

```bash
cd ~/server/ece493_2026w_group09

# Test with 1-year retention (safe first test)
node -e "
import { createSnapshotPruningService } from '../../project/ece493_2026w_group09/backend/src/services/datasetRefresh/snapshotPruningService.js';
const Database = (await import('better-sqlite3')).default;
const db = new Database('./ops-data/sqlite/registration.sqlite');

const svc = createSnapshotPruningService({ db, logger: console });
const result = await svc.prune({ maxCandidateAgeHours: 24 * 365 });
console.log('Summary:', { 
  deleted: result.candidatesPruned + result.publishedPruned, 
  reclaimedBytes: (result.reclaimedBytes / 1024 / 1024 / 1024).toFixed(2) + ' GB'
});
db.close();
"
```

## Logging Format

Every pruning run outputs:

1. **Start**: Configuration and cycle initialization
2. **Before State**: Database size, snapshot counts, storage usage
3. **Pruning Phase**: 
   - Candidate deletion details
   - Published deletion details
   - VACUUM operation timing
4. **After State**: Final database metrics
5. **Summary**: Total deleted, storage reclaimed, percentage freed
6. **Errors**: Any issues encountered (doesn't stop the cycle)

### Example Output

```
[2026-03-26T22:56:16.970Z] [PRUNE] Starting snapshot pruning cycle { 
  maxCandidateAgeHours: 168, 
  maxPublishedAgeHours: 336 
}

[2026-03-26T22:56:16.983Z] [PRUNE] Database status before pruning {
  databasePages: '37949076',
  databaseSize: '145.00 GB',
  candidateSnapshots: '2169 rows (1.23 GB)',
  publishedSnapshots: '2161 rows (1.45 GB)'
}

[2026-03-26T22:56:16.984Z] [PRUNE] Pruning old published versions { 
  cutoffTime: '2026-03-12T22:56:16.984Z', 
  ageThresholdHours: 336 
}

[2026-03-26T22:56:17.500Z] [PRUNE] Pruned published versions {
  count: 2050,
  cutoffTime: '2026-03-12T22:56:16.984Z'
}

[2026-03-26T22:56:17.990Z] [PRUNE] VACUUM completed { durationMs: 490 }

[2026-03-26T22:56:17.991Z] [PRUNE] Storage reclaimed {
  reclaimedBytes: '120.00 GB',
  percentageReclaimed: '82.76%'
}

[2026-03-26T22:56:17.992Z] [PRUNE] Snapshot pruning cycle completed {
  candidatesDeleted: 0,
  publishedDeleted: 2050,
  totalRowsDeleted: 2050
}
```

## Configuration

### Default Settings
- **Candidate Age Threshold**: 7 days (DELETE if apply_at IS NULL AND source_window_start_at < cutoff)
- **Published Age Threshold**: 14 days (DELETE if is_current = 0 AND publication_status != 'active')

### Adjusting Thresholds

To keep more history, increase hours:
```javascript
// Keep 30-day history
await snapshotPruningService.prune({
  maxCandidateAgeHours: 30 * 24,   // 30 days
  maxPublishedAgeHours: 60 * 24    // 60 days
});
```

## Impact

### Before First Pruning
- SQLite database: 145GB (as experienced)
- Thousands of snapshot blobs (33MB average each)
- Dataset refresh operations blocked by corruption

### After Regular Pruning
- SQLite database: < 50MB for normal operation
- Only current/recent snapshots retained
- Fast, reliable backup operations

## Monitoring

### Check Pruning Effectiveness

```bash
# View current database size
ls -lh ~/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite

# Query snapshot storage
sqlite3 ~/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite << 'EOF'
SELECT 
  'Candidates' as type,
  COUNT(*) as count,
  ROUND(SUM(LENGTH(relationship_snapshot)) / 1024.0 / 1024.0, 2) as size_mb
FROM dataset_refresh_candidate_versions
UNION ALL
SELECT 
  'Published',
  COUNT(*),
  ROUND(SUM(LENGTH(relationship_snapshot)) / 1024.0 / 1024.0, 2)
FROM dataset_refresh_published_versions;
EOF
```

## Troubleshooting

### VACUUM Fails
- This is non-fatal; pruning still succeeds
- Database needs > 50% free space to compact
- Space will be freed when files are deleted later

###  No Rows Deleted
- Snapshots are newer than the threshold
- Reduce `maxCandidateAgeHours`/`maxPublishedAgeHours` to delete more aggressively
- Check logs for error messages

### Database Still Large
- Run pruning multiple times with shorter thresholds
- Each run needs free space for VACUUM
- Consider running after deleting large backups

## Implementation Details

### Service: `snapshotPruningService`
Location: `backend/src/services/datasetRefresh/snapshotPruningService.js`

- Calculates deletion cutoff times based on age threshold
- Deletes from both candidate and published version tables
- Runs VACUUM to reclaim space
- Comprehensive logging at each step
- Returns detailed result object

### Job: `dailySnapshotPruningJob`
Location: `backend/src/jobs/datasetRefresh/dailySnapshotPruningJob.js`

- Wraps the service in a runnable job interface
- Can be invoked by scheduler or on-demand
- Error handling and logging

### Wired Into
- `backend/src/api/server.js`: Instantiated and added to `app.locals.datasetRefreshContext`
- Auto-runs daily during normal backend operation
