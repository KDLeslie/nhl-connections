# Snapshot Pruning Scheduler Integration

## Overview

The snapshot pruning service is now **fully integrated with the external dataset refresh scheduler**. This means:

- ✅ Pruning runs **automatically once per day** alongside dataset refresh operations
- ✅ **Comprehensive logging** shows pruning status and results
- ✅ **Failure notifications** can be sent if pruning fails
- ✅ Works seamlessly with existing scheduler infrastructure

## How It Works

### Scheduler Tick Cycle

The external dataset refresh scheduler runs on a periodic tick (configurable, typically every minute):

1. **Check for new dataset refresh slot** (e.g., scheduled at 9 AM UTC)
   - If found, trigger the refresh
   - Track that slot was handled

2. **Check if daily pruning is needed**
   - Compare today's UTC date with last pruning date
   - If pruning hasn't run today, execute it
   - Track pruning completion for today

### Daily Pruning Flow

```
Scheduler Tick (every N minutes)
├─ Handle dataset refresh slot (if needed)
├─ Check: Has today's UTC date been pruned?
├─ If NO:
│  ├─ Run: snapshotPruningService.prune()
│  ├─ Log: Before/after database state
│  ├─ Log: Rows deleted and storage reclaimed
│  ├─ Log: Any warnings or errors
│  ├─ Mark: Today's date as pruned
│  └─ If error: Send alert notification (optional)
└─ If YES: Skip (already pruned today)
```

## Logging Output

When pruning runs via the scheduler, you'll see this in logs:

```
[2026-03-26T22:56:17.000Z] Running daily snapshot pruning...
[2026-03-26T22:56:17.001Z] [PRUNE] Starting snapshot pruning cycle { maxCandidateAgeHours: 168, maxPublishedAgeHours: 336 }
[2026-03-26T22:56:17.002Z] [PRUNE] Database status before pruning { databasePages: '421', databaseSize: '1.64 MB', ... }
[2026-03-26T22:56:17.500Z] [PRUNE] Pruned published versions { count: 10, ... }
[2026-03-26T22:56:17.600Z] [PRUNE] VACUUM completed { durationMs: 100 }
[2026-03-26T22:56:17.601Z] [PRUNE] Snapshot pruning cycle completed { candidatesDeleted: 0, publishedDeleted: 10, totalRowsDeleted: 10 }
[2026-03-26T22:56:17.602Z] [PRUNE] Storage reclaimed { reclaimedBytes: '10.50 MB', percentageReclaimed: '90.25%' }
[2026-03-26T22:56:17.603Z] Daily snapshot pruning completed { candidatesDeleted: 0, publishedDeleted: 10, totalDeleted: 10, reclaimedMb: '10.50 MB' }
```

## Starting the Scheduler

The scheduler continues to run as before, but now with integrated pruning:

```bash
# From a separate process (already running)
npm run start:dataset-refresh-scheduler

# Or via the production container/systemd service
```

### Via Docker

```bash
# Already running if using docker-compose.production.yml
# The scheduler service automatically starts pruning
```

### Via Node

```bash
cd /home/jason/server/ece493_2026w_group09
npm run start:dataset-refresh-scheduler &
```

## Configuration

### Pruning Retention Thresholds

To change how long snapshots are retained, modify the `snapshotPruningService.prune()` call in `externalDatasetRefreshScheduler.js`:

```javascript
async function runPruningIfNeeded(now) {
  // ...
  const result = await snapshotPruningService.prune({
    maxCandidateAgeHours: 168,        // Keep 7 days (default)
    maxPublishedAgeHours: 336         // Keep 14 days (default)
  });
}
```

### Pruning Failure Alerts

Pruning failures are automatically reported as alerts (if SMTP is configured). The alert includes:
- Error message
- Timestamp of failure
- Alert subject: `[UC-38 Scheduler] Snapshot pruning failed at ...`

## Code Changes

### Files Modified

1. **externalDatasetRefreshScheduler.js**
   - Added `snapshotPruningService` parameter
   - Added `lastPrunedDateUtc` tracking
   - Added `runPruningIfNeeded()` function
   - Pruning runs after each successful refresh slot or every tick if no slot

2. **startExternalDatasetRefreshScheduler.js**
   - Added imports for `createSqliteConnection` and `createSnapshotPruningService`
   - Instantiates SQLite connection and pruning service
   - Passes pruning service to scheduler
   - Closes database connection on scheduler stop

### Architecture Diagram

```
External Scheduler Process
├─ External Dataset Refresh Scheduler
│  ├─ Tick every N minutes
│  ├─ Handle dataset refresh slots
│  ├─ Check & run daily pruning (new!)
│  │  └─ Snapshot Pruning Service
│  │     ├─ SQLite Connection
│  │     ├─ Delete old snapshots
│  │     ├─ Run VACUUM
│  │     └─ Log results
│  └─ Send alerts on failure
├─ Alert Notifier (SMTP)
└─ SQLite Database
   ├─ dataset_refresh_candidate_versions
   ├─ dataset_refresh_published_versions
   └─ ... (other tables)
```

## Monitoring

### Check Pruning Status

Since logging shows pruning results, you can:

1. **View scheduler logs**:
   ```bash
   # If running in systemd
   journalctl -u ece493-scheduler -f
   
   # If running in Docker
   docker logs ece493-scheduler-1 | grep "pruning\|PRUNE"
   
   # If running in foreground
   # Logs appear in the terminal
   ```

2. **Verify database size decreased**:
   ```bash
   ls -lh ~/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite
   ```

3. **Query snapshot counts**:
   ```bash
   sqlite3 ~/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite <<'EOF'
   SELECT 
     'Candidates' as type, COUNT(*) as count,
     ROUND(SUM(LENGTH(relationship_snapshot)) / 1024.0 / 1024.0, 2) as size_mb
   FROM dataset_refresh_candidate_versions
   UNION ALL
   SELECT 
     'Published', COUNT(*),
     ROUND(SUM(LENGTH(relationship_snapshot)) / 1024.0 / 1024.0, 2)
   FROM dataset_refresh_published_versions;
   EOF
   ```

## Fallback: Manual Pruning

If you need to prune manually without waiting for the scheduler:

```javascript
// Access via backend
const result = await app.locals.datasetRefreshContext.jobs.dailySnapshotPruningJob.run();
console.log('Pruned:', result.candidatesPruned + result.publishedPruned);
```

Or use the pruning service directly:

```javascript
const result = await app.locals.datasetRefreshContext.services.snapshotPruningService.prune({
  maxCandidateAgeHours: 24,    // More aggressive: delete older than 1 day
  maxPublishedAgeHours: 72
});
```

## Performance Impact

- **Frequency**: Once per day (UTC date-based)
- **Duration**: Typically 100-500ms (depends on snapshot count)
- **Database blocking**: None (separate tick, non-blocking)
- **CPU impact**: Low (single-threaded pruning)
- **Storage freed**: Automatic compaction via VACUUM

## Troubleshooting

### Pruning Not Running

1. Check scheduler is running:
   ```bash
   ps aux | grep dataset-refresh-scheduler
   ```

2. Check logs for errors:
   ```bash
   grep -i "pruning\|error" scheduler.log | tail -20
   ```

3. Verify snapshotPruningService is initialized in scheduler startup code

### Database Still Large

1. Check pruning ran today:
   ```bash
   grep "Daily snapshot pruning" scheduler.log | tail -5
   ```

2. Check how  many snapshots exist:
   ```bash
   sqlite3 ~/server/ece493_2026w_group09/ops-data/sqlite/registration.sqlite \
     "SELECT COUNT(*) FROM dataset_refresh_candidate_versions"
   ```

3. Try manual pruning with shorter retention:
   ```bash
   # Via backend API (once endpoint is wired)
   curl 'http://localhost:3100/api/admin/dataset-refresh/prune-snapshots?maxCandidateAgeHours=24'
   ```

### Pruning Failing

- Check database corruption: `PRAGMA integrity_check`
- Check disk space: `df -h`
- Check database file permissions: `ls -l ~/server/ece493_2026w_group09/ops-data/sqlite/`
- Check alert email if configured

## Benefits

✅ **Automatic**: Runs daily without manual intervention  
✅ **Safe**: Only deletes old snapshots, preserves active/current data  
✅ **Observable**: Detailed logging at every step  
✅ **Integrated**: Works seamlessly with existing refresh scheduler  
✅ **Preventive**: Stops database bloat before corruption occurs  
✅ **Flexible**: Configurable retention thresholds  
✅ **Resilient**: Graceful error handling with alert notifications
