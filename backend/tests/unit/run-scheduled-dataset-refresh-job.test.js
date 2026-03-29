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
