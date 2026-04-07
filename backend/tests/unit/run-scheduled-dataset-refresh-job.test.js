/* Purpose: Cover scheduled-refresh job default wait hook function coverage branch. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRunScheduledDatasetRefreshJob } from '../../src/jobs/datasetRefresh/runScheduledDatasetRefresh.js';

test('scheduled refresh job runs publish flow when waitForActiveSnapshot uses the default implementation', async () => {
  const statusTransitions = [];
  const refreshRunAuditService = {
    completeFailedRun() {
      throw new Error('should not fail');
    },
    completeNoChangeRun() {
      throw new Error('should not be no-change');
    },
    completePublishedRun({ publishedDataset, refreshRunId }) {
      return {
        publishedDataset,
        refreshRunId,
        runStatus: 'published'
      };
    },
    getRun(refreshRunId) {
      return {
        refreshRunId,
        sourceCutoffAt: '2026-03-15T12:00:00.000Z'
      };
    },
    markRunStatus(_refreshRunId, status) {
      statusTransitions.push(status);
    }
  };

  const job = createRunScheduledDatasetRefreshJob({
    candidateDatasetService: {
      createCandidateDataset() {
        return {
          candidateVersionId: 'candidate-1',
          relationshipSnapshot: []
        };
      }
    },
    datasetPublicationService: {
      getActiveDataset() {
        return {
          sourceCutoffAt: '2026-03-15T11:00:00.000Z'
        };
      },
      markFallbackDatasetActive() {
        return {
          datasetVersionId: 'dataset-fallback'
        };
      },
      async publishCandidate() {
        return {
          datasetVersionId: 'dataset-1'
        };
      }
    },
    refreshFailureAlertService: {
      raiseAlert() {}
    },
    refreshRetryPolicy: {
      async run(operation) {
        return operation();
      }
    },
    refreshRunAuditService,
    sourceFailureClassifier: {
      classify() {
        return {
          alertType: 'dataset_refresh_failed',
          summary: 'failed'
        };
      }
    },
    sourceIngestionClient: {
      async fetchEligibleChanges() {
        return [
          {
            relationshipId: '8477934::8478402::22::2025-2026::regular_season'
          }
        ];
      }
    },
    sourceNormalizationService: {
      normalizeRecords(records) {
        return records;
      }
    }
  });

  const result = await job.run('refresh-run-1');
  assert.equal(result.runStatus, 'published');
  assert.equal(result.publishedDataset.datasetVersionId, 'dataset-1');
  assert.deepEqual(statusTransitions, ['fetching', 'validating', 'applying_updates', 'quality_checking']);
});

test('scheduled refresh job blocks unsafe scheduled snapshot states before fetch begins', async () => {
  const failedRuns = [];
  const alerts = [];
  const createJob = ({ datasetVersionId, relationshipSnapshot, neo4jRelationshipCount }) =>
    createRunScheduledDatasetRefreshJob({
      candidateDatasetService: {
        createCandidateDataset() {
          throw new Error('should-not-create-candidate');
        }
      },
      datasetPublicationService: {
        getActiveDataset() {
          return {
            datasetVersionId,
            relationshipSnapshot,
            sourceCutoffAt: '2026-03-15T11:00:00.000Z'
          };
        },
        markFallbackDatasetActive() {
          return {
            datasetVersionId: 'dataset-fallback'
          };
        },
        async publishCandidate() {
          throw new Error('should-not-publish');
        }
      },
      playerRelationshipRepository: {
        listRelationships() {
          return Array.from({ length: neo4jRelationshipCount }, (_, index) => ({
            relationshipId: `rel-${index}`
          }));
        }
      },
      refreshFailureAlertService: {
        raiseAlert(input) {
          alerts.push(input);
        }
      },
      refreshRetryPolicy: {
        async run(operation) {
          return operation();
        }
      },
      refreshRunAuditService: {
        completeFailedRun(input) {
          failedRuns.push(input);
          return {
            refreshRunId: input.refreshRunId,
            runStatus: input.classification.runStatus
          };
        },
        getRun(refreshRunId) {
          return {
            refreshRunId,
            sourceCutoffAt: '2026-03-15T12:00:00.000Z',
            triggerType: 'scheduled_daily'
          };
        },
        markRunStatus() {
          throw new Error('should-not-mark-status');
        }
      },
      sourceFailureClassifier: {
        classify(error) {
          return {
            alertType: 'dataset_refresh_failed',
            failureReason: error.code,
            runStatus: 'failed_integrity',
            summary: error.message
          };
        }
      },
      sourceIngestionClient: {
        async fetchEligibleChanges() {
          throw new Error('should-not-fetch');
        }
      },
      sourceNormalizationService: {
        normalizeRecords(records) {
          return records;
        }
      }
    });

  const bootstrapResult = await createJob({
    datasetVersionId: 'dataset-bootstrap',
    neo4jRelationshipCount: 2,
    relationshipSnapshot: []
  }).run('refresh-bootstrap');
  assert.equal(bootstrapResult.runStatus, 'failed_integrity');

  const ratioResult = await createJob({
    datasetVersionId: 'dataset-active',
    neo4jRelationshipCount: 4,
    relationshipSnapshot: [{ relationshipId: 'one' }]
  }).run('refresh-ratio');
  assert.equal(ratioResult.runStatus, 'failed_integrity');

  assert.equal(failedRuns.length, 2);
  assert.equal(alerts.length, 2);
  assert.match(failedRuns[0].classification.failureReason, /candidate_integrity_failed/u);
  assert.match(failedRuns[1].classification.failureReason, /candidate_integrity_failed/u);
});

test('scheduled refresh job blocks unsafe manual recovery snapshot states before fetch begins', async () => {
  const failedRuns = [];
  const alerts = [];
  const job = createRunScheduledDatasetRefreshJob({
    candidateDatasetService: {
      createCandidateDataset() {
        throw new Error('should-not-create-candidate');
      }
    },
    datasetPublicationService: {
      getActiveDataset() {
        return {
          datasetVersionId: 'dataset-active',
          relationshipSnapshot: [{ relationshipId: 'one' }],
          sourceCutoffAt: '2026-03-15T11:00:00.000Z'
        };
      },
      markFallbackDatasetActive() {
        return {
          datasetVersionId: 'dataset-fallback'
        };
      },
      async publishCandidate() {
        throw new Error('should-not-publish');
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return Array.from({ length: 4 }, (_, index) => ({
          relationshipId: `rel-${index}`
        }));
      }
    },
    refreshFailureAlertService: {
      raiseAlert(input) {
        alerts.push(input);
      }
    },
    refreshRetryPolicy: {
      async run(operation) {
        return operation();
      }
    },
    refreshRunAuditService: {
      completeFailedRun(input) {
        failedRuns.push(input);
        return {
          refreshRunId: input.refreshRunId,
          runStatus: input.classification.runStatus
        };
      },
      getRun(refreshRunId) {
        return {
          refreshRunId,
          sourceCutoffAt: '2026-03-15T12:00:00.000Z',
          triggerType: 'manual_recovery'
        };
      },
      markRunStatus() {
        throw new Error('should-not-mark-status');
      }
    },
    sourceFailureClassifier: {
      classify(error) {
        return {
          alertType: 'dataset_refresh_failed',
          failureReason: error.code,
          runStatus: 'failed_integrity',
          summary: error.message
        };
      }
    },
    sourceIngestionClient: {
      async fetchEligibleChanges() {
        throw new Error('should-not-fetch');
      }
    },
    sourceNormalizationService: {
      normalizeRecords(records) {
        return records;
      }
    }
  });

  const result = await job.run('refresh-manual-unsafe');
  assert.equal(result.runStatus, 'failed_integrity');
  assert.equal(failedRuns.length, 1);
  assert.equal(alerts.length, 1);
  assert.match(failedRuns[0].classification.failureReason, /candidate_integrity_failed/u);
});

test('scheduled refresh job treats missing dataset ids and non-array snapshots as unsafe when Neo4j already has active relationships', async () => {
  const failedRuns = [];
  const alerts = [];
  const job = createRunScheduledDatasetRefreshJob({
    candidateDatasetService: {
      createCandidateDataset() {
        throw new Error('should-not-create-candidate');
      }
    },
    datasetPublicationService: {
      getActiveDataset() {
        return {
          datasetVersionId: '   ',
          relationshipSnapshot: {
            unexpected: true
          },
          sourceCutoffAt: '2026-03-15T11:00:00.000Z'
        };
      },
      markFallbackDatasetActive() {
        return {
          datasetVersionId: 'dataset-fallback'
        };
      },
      async publishCandidate() {
        throw new Error('should-not-publish');
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [{ relationshipId: 'rel-1' }];
      }
    },
    refreshFailureAlertService: {
      raiseAlert(input) {
        alerts.push(input);
      }
    },
    refreshRetryPolicy: {
      async run(operation) {
        return operation();
      }
    },
    refreshRunAuditService: {
      completeFailedRun(input) {
        failedRuns.push(input);
        return {
          refreshRunId: input.refreshRunId,
          runStatus: input.classification.runStatus
        };
      },
      getRun(refreshRunId) {
        return {
          refreshRunId,
          sourceCutoffAt: '2026-03-15T12:00:00.000Z',
          triggerType: 'scheduled_daily'
        };
      },
      markRunStatus() {
        throw new Error('should-not-mark-status');
      }
    },
    sourceFailureClassifier: {
      classify(error) {
        return {
          alertType: 'dataset_refresh_failed',
          failureReason: error.code,
          runStatus: 'failed_integrity',
          summary: error.message
        };
      }
    },
    sourceIngestionClient: {
      async fetchEligibleChanges() {
        throw new Error('should-not-fetch');
      }
    },
    sourceNormalizationService: {
      normalizeRecords(records) {
        return records;
      }
    }
  });

  const result = await job.run('refresh-missing-dataset-id');
  assert.equal(result.runStatus, 'failed_integrity');
  assert.equal(failedRuns.length, 1);
  assert.equal(alerts.length, 1);
  assert.match(failedRuns[0].classification.summary, /datasetVersionId=unknown/u);
});

test('scheduled refresh job treats blank dataset ids as unknown in ratio-based integrity failures', async () => {
  const failedRuns = [];
  const job = createRunScheduledDatasetRefreshJob({
    candidateDatasetService: {
      createCandidateDataset() {
        throw new Error('should-not-create-candidate');
      }
    },
    datasetPublicationService: {
      getActiveDataset() {
        return {
          datasetVersionId: '   ',
          relationshipSnapshot: [{ relationshipId: 'rel-1' }],
          sourceCutoffAt: '2026-03-15T11:00:00.000Z'
        };
      },
      markFallbackDatasetActive() {
        return {
          datasetVersionId: 'dataset-fallback'
        };
      },
      async publishCandidate() {
        throw new Error('should-not-publish');
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [
          { relationshipId: 'neo4j-1' },
          { relationshipId: 'neo4j-2' },
          { relationshipId: 'neo4j-3' }
        ];
      }
    },
    refreshFailureAlertService: {
      raiseAlert() {}
    },
    refreshRetryPolicy: {
      async run(operation) {
        return operation();
      }
    },
    refreshRunAuditService: {
      completeFailedRun(input) {
        failedRuns.push(input);
        return {
          refreshRunId: input.refreshRunId,
          runStatus: input.classification.runStatus
        };
      },
      getRun(refreshRunId) {
        return {
          refreshRunId,
          sourceCutoffAt: '2026-03-15T12:00:00.000Z',
          triggerType: 'scheduled_daily'
        };
      },
      markRunStatus() {
        throw new Error('should-not-mark-status');
      }
    },
    sourceFailureClassifier: {
      classify(error) {
        return {
          alertType: 'dataset_refresh_failed',
          failureReason: error.code,
          runStatus: 'failed_integrity',
          summary: error.message
        };
      }
    },
    sourceIngestionClient: {
      async fetchEligibleChanges() {
        throw new Error('should-not-fetch');
      }
    },
    sourceNormalizationService: {
      normalizeRecords(records) {
        return records;
      }
    }
  });

  const result = await job.run('refresh-ratio-unknown');
  assert.equal(result.runStatus, 'failed_integrity');
  assert.match(failedRuns[0].classification.summary, /datasetVersionId=unknown/u);
  assert.match(failedRuns[0].classification.summary, /ratio=0\.333/u);
});

test('scheduled refresh job treats nullish dataset ids as unknown in empty-snapshot integrity failures', async () => {
  const failedRuns = [];
  const job = createRunScheduledDatasetRefreshJob({
    candidateDatasetService: {
      createCandidateDataset() {
        throw new Error('should-not-create-candidate');
      }
    },
    datasetPublicationService: {
      getActiveDataset() {
        return {
          relationshipSnapshot: [],
          sourceCutoffAt: '2026-03-15T11:00:00.000Z'
        };
      },
      markFallbackDatasetActive() {
        return {
          datasetVersionId: 'dataset-fallback'
        };
      },
      async publishCandidate() {
        throw new Error('should-not-publish');
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [{ relationshipId: 'neo4j-1' }];
      }
    },
    refreshFailureAlertService: {
      raiseAlert() {}
    },
    refreshRetryPolicy: {
      async run(operation) {
        return operation();
      }
    },
    refreshRunAuditService: {
      completeFailedRun(input) {
        failedRuns.push(input);
        return {
          refreshRunId: input.refreshRunId,
          runStatus: input.classification.runStatus
        };
      },
      getRun(refreshRunId) {
        return {
          refreshRunId,
          sourceCutoffAt: '2026-03-15T12:00:00.000Z',
          triggerType: 'scheduled_daily'
        };
      },
      markRunStatus() {
        throw new Error('should-not-mark-status');
      }
    },
    sourceFailureClassifier: {
      classify(error) {
        return {
          alertType: 'dataset_refresh_failed',
          failureReason: error.code,
          runStatus: 'failed_integrity',
          summary: error.message
        };
      }
    },
    sourceIngestionClient: {
      async fetchEligibleChanges() {
        throw new Error('should-not-fetch');
      }
    },
    sourceNormalizationService: {
      normalizeRecords(records) {
        return records;
      }
    }
  });

  const result = await job.run('refresh-nullish-dataset-id');
  assert.equal(result.runStatus, 'failed_integrity');
  assert.match(failedRuns[0].classification.summary, /datasetVersionId=unknown/u);
});
