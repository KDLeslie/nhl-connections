/* Purpose: Cover daily snapshot pruning job success and error logging branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createDailySnapshotPruningJob } from '../../src/jobs/datasetRefresh/dailySnapshotPruningJob.js';

test('daily snapshot pruning job returns service result and logs success', async () => {
  const infoLogs = [];
  const logger = {
    info(message, details) {
      infoLogs.push({ details, message });
    }
  };

  const expected = {
    candidatesPruned: 2,
    publishedPruned: 3,
    reclaimedBytes: 2048
  };
  const job = createDailySnapshotPruningJob({
    snapshotPruningService: {
      async prune(options) {
        assert.deepEqual(options, {
          maxCandidateAgeHours: 24
        });
        return expected;
      }
    },
    logger
  });

  const result = await job.run({
    maxCandidateAgeHours: 24
  });

  assert.deepEqual(result, expected);
  assert.equal(infoLogs.length, 1);
  assert.equal(
    infoLogs[0].message,
    '[DAILY_PRUNE_JOB] Snapshot pruning job completed successfully'
  );
  assert.deepEqual(infoLogs[0].details, expected);
});

test('daily snapshot pruning job logs thrown Error details and rethrows', async () => {
  const errorLogs = [];
  const logger = {
    error(message, details) {
      errorLogs.push({ details, message });
    }
  };
  const failure = new Error('expected prune failure');
  const job = createDailySnapshotPruningJob({
    snapshotPruningService: {
      async prune() {
        throw failure;
      }
    },
    logger
  });

  await assert.rejects(() => job.run(), (error) => error === failure);
  assert.equal(errorLogs.length, 1);
  assert.equal(errorLogs[0].message, '[DAILY_PRUNE_JOB] Snapshot pruning job failed');
  assert.equal(errorLogs[0].details.error, 'expected prune failure');
  assert.equal(typeof errorLogs[0].details.stack, 'string');
});

test('daily snapshot pruning job stringifies non-Error failures and preserves undefined stack', async () => {
  const errorLogs = [];
  const logger = {
    error(message, details) {
      errorLogs.push({ details, message });
    }
  };
  const failure = 'string-failure';
  const job = createDailySnapshotPruningJob({
    snapshotPruningService: {
      async prune() {
        throw failure;
      }
    },
    logger
  });

  await assert.rejects(() => job.run(), (error) => error === failure);
  assert.equal(errorLogs.length, 1);
  assert.equal(errorLogs[0].message, '[DAILY_PRUNE_JOB] Snapshot pruning job failed');
  assert.equal(errorLogs[0].details.error, 'string-failure');
  assert.equal(errorLogs[0].details.stack, undefined);
});
