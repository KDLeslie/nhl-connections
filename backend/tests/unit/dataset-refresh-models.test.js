/* Purpose: Cover UC-38 model and environment validation branches that are not reached through API tests alone. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getDatasetRefreshEnv } from '../../src/config/env.js';
import {
  createCandidateDatasetVersion,
  createDailyRefreshRun,
  createMatchValidationBinding,
  createPublishedDatasetVersion,
  createRefreshFailureAlert
} from '../../src/models/datasetRefresh/index.js';

test('dataset refresh env reads defaults and environment overrides', () => {
  const originalEnv = {
    ...process.env
  };

  try {
    delete process.env.DATASET_REFRESH_MAX_FETCH_RETRIES;
    delete process.env.DATASET_REFRESH_MAX_STALENESS_HOURS;
    delete process.env.DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE;
    delete process.env.DATASET_REFRESH_PUBLICATION_TARGET_MINUTES;
    delete process.env.DATASET_REFRESH_RETRY_DELAY_MS;
    assert.equal(getDatasetRefreshEnv().retryDelayMilliseconds, 0);
    assert.equal(getDatasetRefreshEnv().persistRelationshipSnapshotsInSqlite, null);

    process.env.DATASET_REFRESH_MAX_FETCH_RETRIES = '5';
    process.env.DATASET_REFRESH_MAX_STALENESS_HOURS = '48';
    process.env.DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE = 'false';
    process.env.DATASET_REFRESH_PUBLICATION_TARGET_MINUTES = '20';
    process.env.DATASET_REFRESH_RETRY_DELAY_MS = '15';

    const config = getDatasetRefreshEnv();
    assert.equal(config.maxFetchRetries, 5);
    assert.equal(config.maxDatasetStalenessHours, 48);
    assert.equal(config.persistRelationshipSnapshotsInSqlite, false);
    assert.equal(config.publicationTargetMinutes, 20);
    assert.equal(config.retryDelayMilliseconds, 15);

    process.env.DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE = 'true';
    assert.equal(getDatasetRefreshEnv().persistRelationshipSnapshotsInSqlite, true);

    process.env.DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE = 'maybe';
    assert.equal(getDatasetRefreshEnv().persistRelationshipSnapshotsInSqlite, null);
  } finally {
    Object.keys(process.env).forEach((key) => {
      if (!(key in originalEnv)) {
        delete process.env[key];
      }
    });
    Object.entries(originalEnv).forEach(([key, value]) => {
      process.env[key] = value;
    });
  }
});

test('daily refresh runs enforce failed-run and no-change validation rules', () => {
  const validRun = createDailyRefreshRun({
    activeDatasetStateAfterRun: 'newly_published',
    activeDatasetVersionAfterRun: 'dataset-1',
    actualStartAt: '2026-03-15T12:00:00.000Z',
    completedAt: '2026-03-15T12:10:00.000Z',
    failureReason: null,
    publicationChanged: true,
    publicationOutcomeReason: 'published_new_dataset_version',
    refreshRunId: 'refresh-valid',
    runStatus: 'published',
    scheduledStartAt: '2026-03-15T12:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z',
    triggerType: 'manual_recovery'
  });
  assert.equal(validRun.triggerType, 'manual_recovery');

  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        publicationChanged: true,
        refreshRunId: 'refresh-1',
        runStatus: 'completed_no_change',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /publicationChanged/
  );

  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-2',
        runStatus: 'failed_fetch',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /failureReason/
  );

  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'unsupported',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: 'bad-date',
        publicationChanged: 'yes',
        refreshRunId: 'refresh-3',
        runStatus: 'unsupported',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'unsupported'
      }),
    /actualStartAt|triggerType/
  );
});

test('candidate, published, binding, and alert models reject invalid inputs', () => {
  const validCandidate = createCandidateDatasetVersion({
    appliedAt: null,
    candidateVersionId: 'candidate-valid',
    changeRecordCount: 1,
    integrityStatus: 'passed',
    refreshRunId: 'refresh-1',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T11:00:00.000Z',
    validationStatus: 'validated'
  });
  const validPublished = createPublishedDatasetVersion({
    datasetVersionId: 'dataset-valid',
    publicationStatus: 'last_known_good',
    publishedAt: '2026-03-15T12:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-1',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
  });
  const validBinding = createMatchValidationBinding({
    boundAt: '2026-03-15T12:00:00.000Z',
    datasetVersionId: 'dataset-1',
    matchId: 'match-1',
    matchValidationBindingId: 'binding-valid'
  });
  const validAlert = createRefreshFailureAlert({
    activeDatasetVersionAtAlert: 'dataset-1',
    alertId: 'alert-valid',
    alertStatus: 'acknowledged',
    alertType: 'fetch_failure',
    raisedAt: '2026-03-15T12:00:00.000Z',
    refreshRunId: 'refresh-1',
    summary: 'summary'
  });

  assert.equal(validCandidate.validationStatus, 'validated');
  assert.equal(validPublished.publicationStatus, 'last_known_good');
  assert.equal(validBinding.bindingStatus, 'active');
  assert.equal(validAlert.alertStatus, 'acknowledged');

  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: 'candidate-1',
        changeRecordCount: -1,
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T11:00:00.000Z',
        sourceWindowStartAt: '2026-03-15T12:00:00.000Z'
      }),
    /non-negative integer/
  );
  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: 'candidate-1',
        changeRecordCount: 1,
        integrityStatus: 'unsupported',
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
        sourceWindowStartAt: '2026-03-15T11:00:00.000Z',
        validationStatus: 'unsupported'
      }),
    /validationStatus|integrityStatus/
  );

  assert.throws(
    () =>
      createPublishedDatasetVersion({
        datasetVersionId: 'dataset-1',
        publishedAt: '2026-03-15T12:00:00.000Z',
        publishedFromRefreshRunId: 'refresh-1',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        stalenessDeadlineAt: '2026-03-15T11:00:00.000Z'
      }),
    /stalenessDeadlineAt/
  );
  assert.throws(
    () =>
      createPublishedDatasetVersion({
        datasetVersionId: 'dataset-1',
        publicationStatus: 'unsupported',
        publishedAt: 'bad-date',
        publishedFromRefreshRunId: 'refresh-1',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
      }),
    /publishedAt|publicationStatus/
  );

  assert.throws(
    () =>
      createMatchValidationBinding({
        bindingStatus: 'released',
        boundAt: '2026-03-15T12:00:00.000Z',
        datasetVersionId: 'dataset-1',
        matchId: 'match-1',
        matchValidationBindingId: 'binding-1'
      }),
    /releasedAt/
  );
  assert.throws(
    () =>
      createMatchValidationBinding({
        bindingStatus: 'unsupported',
        boundAt: 'bad-date',
        datasetVersionId: 'dataset-1',
        matchId: 'match-1',
        matchValidationBindingId: 'binding-1',
        releasedAt: null
      }),
    /boundAt|bindingStatus/
  );

  assert.throws(
    () =>
      createRefreshFailureAlert({
        activeDatasetVersionAtAlert: 'dataset-1',
        alertId: 'alert-1',
        alertType: 'bad_alert_type',
        raisedAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-1',
        summary: 'bad'
      }),
    /alertType/
  );
  assert.throws(
    () =>
      createRefreshFailureAlert({
        activeDatasetVersionAtAlert: 'dataset-1',
        alertId: 'alert-1',
        alertStatus: 'unsupported',
        alertType: 'fetch_failure',
        raisedAt: 'bad-date',
        refreshRunId: 'refresh-1',
        summary: 'bad'
      }),
    /raisedAt|alertStatus/
  );
});

test('dataset-refresh models also reject missing required strings and isolated enum failures', () => {
  const defaultActiveStateRun = createDailyRefreshRun({
    activeDatasetVersionAfterRun: 'dataset-default-active-state',
    actualStartAt: '2026-03-15T12:00:00.000Z',
    refreshRunId: 'refresh-default-active-state',
    scheduledStartAt: '2026-03-15T12:00:00.000Z',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z',
    triggerType: 'scheduled_daily'
  });
  assert.equal(defaultActiveStateRun.activeDatasetStateAfterRun, 'last_known_good');

  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-invalid-trigger',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'unsupported'
      }),
    /triggerType/
  );
  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: '',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-empty-dataset',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /activeDatasetVersionAfterRun/
  );
  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'unsupported',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-invalid-state',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /activeDatasetStateAfterRun/
  );
  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        publicationChanged: 'yes',
        refreshRunId: 'refresh-invalid-publication-flag',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /publicationChanged/
  );
  assert.throws(
    () =>
      createDailyRefreshRun({
        activeDatasetStateAfterRun: 'last_known_good',
        activeDatasetVersionAfterRun: 'dataset-1',
        actualStartAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-invalid-run-status',
        runStatus: 'unsupported',
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled_daily'
      }),
    /runStatus/
  );

  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: 'candidate-iso-error',
        changeRecordCount: 1,
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
        sourceWindowStartAt: 'bad-date'
      }),
    /sourceWindowStartAt/
  );
  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: '',
        changeRecordCount: 1,
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
        sourceWindowStartAt: '2026-03-15T11:00:00.000Z'
      }),
    /candidateVersionId/
  );
  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: 'candidate-1',
        changeRecordCount: 1,
        integrityStatus: 'unsupported',
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
        sourceWindowStartAt: '2026-03-15T11:00:00.000Z',
        validationStatus: 'validated'
      }),
    /integrityStatus/
  );
  assert.throws(
    () =>
      createCandidateDatasetVersion({
        candidateVersionId: 'candidate-1',
        changeRecordCount: 1,
        integrityStatus: 'passed',
        refreshRunId: 'refresh-1',
        sourceWindowEndAt: '2026-03-15T10:00:00.000Z',
        sourceWindowStartAt: '2026-03-15T11:00:00.000Z',
        validationStatus: 'validated'
      }),
    /sourceWindowEndAt/
  );

  assert.throws(
    () =>
      createPublishedDatasetVersion({
        datasetVersionId: '',
        publishedAt: '2026-03-15T12:00:00.000Z',
        publishedFromRefreshRunId: 'refresh-1',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
      }),
    /datasetVersionId/
  );
  assert.throws(
    () =>
      createPublishedDatasetVersion({
        datasetVersionId: 'dataset-1',
        publicationStatus: 'unsupported',
        publishedAt: '2026-03-15T12:00:00.000Z',
        publishedFromRefreshRunId: 'refresh-1',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        stalenessDeadlineAt: '2026-03-16T12:00:00.000Z'
      }),
    /publicationStatus/
  );

  assert.throws(
    () =>
      createMatchValidationBinding({
        boundAt: '2026-03-15T12:00:00.000Z',
        datasetVersionId: '',
        matchId: 'match-1',
        matchValidationBindingId: 'binding-1'
      }),
    /datasetVersionId/
  );
  assert.throws(
    () =>
      createMatchValidationBinding({
        bindingStatus: 'unsupported',
        boundAt: '2026-03-15T12:00:00.000Z',
        datasetVersionId: 'dataset-1',
        matchId: 'match-1',
        matchValidationBindingId: 'binding-1'
      }),
    /bindingStatus/
  );

  assert.throws(
    () =>
      createRefreshFailureAlert({
        activeDatasetVersionAtAlert: '',
        alertId: 'alert-1',
        alertType: 'fetch_failure',
        raisedAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-1',
        summary: 'bad'
      }),
    /activeDatasetVersionAtAlert/
  );
  assert.throws(
    () =>
      createRefreshFailureAlert({
        activeDatasetVersionAtAlert: 'dataset-1',
        alertId: 'alert-1',
        alertStatus: 'unsupported',
        alertType: 'fetch_failure',
        raisedAt: '2026-03-15T12:00:00.000Z',
        refreshRunId: 'refresh-1',
        summary: 'bad'
      }),
    /alertStatus/
  );
});
