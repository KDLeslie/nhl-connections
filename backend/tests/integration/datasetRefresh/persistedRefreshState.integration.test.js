/* Purpose: Verify UC-38 refresh runs and active dataset metadata survive backend restarts with file-backed SQLite persistence. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../../../src/api/server.js';
import {
  adminHeaders,
  createScheduledRefreshPayload,
  createSourceRecord
} from '../../helpers/dataset-refresh-fixtures.js';
import {
  getDatasetRefreshRunStatus,
  postDatasetRefreshRun,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock } from '../../helpers/test-app.js';

test('file-backed SQLite keeps active dataset and refresh-run records across app recreation', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dataset-refresh-persist-'));
  const databasePath = path.join(tempDir, 'registration.sqlite');
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  let firstApp = null;
  let secondApp = null;

  try {
    firstApp = createApp({
      databasePath,
      now: () => clock.now(),
      testControls: {
        datasetRefreshSource: {
          records: [createSourceRecord()]
        }
      }
    });
    const firstServer = await startTestServer(firstApp);
    const accepted = await postDatasetRefreshRun(
      firstServer.baseUrl,
      createScheduledRefreshPayload(),
      adminHeaders()
    );
    const status = await getDatasetRefreshRunStatus(
      firstServer.baseUrl,
      accepted.body.refreshRunId,
      adminHeaders()
    );
    const firstDataset =
      firstApp.locals.datasetRefreshContext.repositories.datasetVersionRepository.getCurrentDatasetOrThrow();

    assert.equal(status.status, 200);
    assert.equal(status.body.runStatus, 'published');
    assert.equal(firstDataset.datasetVersionId, `dataset-${accepted.body.refreshRunId}`);

    firstApp.locals.registrationContext.db.close();
    firstApp = null;

    secondApp = createApp({
      databasePath,
      now: () => clock.now()
    });
    const secondDataset =
      secondApp.locals.datasetRefreshContext.repositories.datasetVersionRepository.getCurrentDatasetOrThrow();
    const persistedRun =
      secondApp.locals.datasetRefreshContext.repositories.refreshRunRepository.getRun(
        accepted.body.refreshRunId
      );

    assert.equal(secondDataset.datasetVersionId, firstDataset.datasetVersionId);
    assert.equal(secondDataset.publicationStatus, firstDataset.publicationStatus);
    assert.equal(persistedRun.refreshRunId, accepted.body.refreshRunId);
    assert.equal(persistedRun.runStatus, 'published');
  } finally {
    if (firstApp) {
      firstApp.locals.registrationContext.db.close();
    }
    if (secondApp) {
      secondApp.locals.registrationContext.db.close();
    }
    fs.rmSync(tempDir, {
      force: true,
      recursive: true
    });
  }
});
