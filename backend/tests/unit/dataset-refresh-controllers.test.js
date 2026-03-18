/* Purpose: Cover UC-38 controller and mapper edge cases that are awkward to reach through route tests alone. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createGetDailyRefreshRunStatusHandler } from '../../src/api/admin/datasetRefresh/getDailyRefreshRunStatusController.js';
import { createRefreshErrorMapper } from '../../src/api/admin/datasetRefresh/refreshErrorMapper.js';
import { createRefreshResponseMapper } from '../../src/api/admin/datasetRefresh/refreshResponseMapper.js';
import { createStartDailyRefreshRunHandler } from '../../src/api/admin/datasetRefresh/startDailyRefreshRunController.js';

function createResponseRecorder() {
  return {
    body: null,
    statusCode: null,
    json(payload) {
      this.body = payload;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('refresh mappers expose generic errors, multi-field validation, and fetching accepted responses', () => {
  const refreshErrorMapper = createRefreshErrorMapper();
  const refreshResponseMapper = createRefreshResponseMapper();

  const genericError = refreshErrorMapper.toApiError('plain failure');
  const validationError = refreshErrorMapper.validationError(
    [
      refreshErrorMapper.buildFieldError('triggerType', 'invalid_trigger_type', 'bad'),
      refreshErrorMapper.buildFieldError('sourceCutoffAt', 'missing_required_field', 'bad')
    ],
    'invalid'
  );
  const fetchingResponse = refreshResponseMapper.mapAcceptedRun({
    refreshRunId: 'refresh-1',
    runStatus: 'fetching',
    sourceCutoffAt: '2026-03-15T12:00:00.000Z'
  });

  assert.equal(genericError.errorCode, 'dataset_refresh_internal_error');
  assert.equal(validationError.errorCode, 'validation_failed');
  assert.equal(fetchingResponse.runStatus, 'fetching');
});

test('start controller returns mapped validation and generic runtime errors', async () => {
  const refreshErrorMapper = createRefreshErrorMapper();
  const refreshResponseMapper = createRefreshResponseMapper();
  const nextErrors = [];
  const response = createResponseRecorder();
  const startHandler = createStartDailyRefreshRunHandler({
    refreshErrorMapper,
    refreshResponseMapper,
    refreshRunAuditService: {
      createRun() {
        return {
          refreshRunId: 'refresh-1',
          runStatus: 'scheduled',
          sourceCutoffAt: '2026-03-15T12:00:00.000Z'
        };
      }
    },
    scheduledDatasetRefreshJob: {
      async run() {
        throw new Error('boom');
      }
    }
  });

  await startHandler(
    {
      body: null,
      headers: {
        'x-player-role': 'admin'
      }
    },
    response,
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors[0] instanceof ApiError, true);
  assert.equal(nextErrors[0].errorCode, 'invalid_request_body');

  nextErrors.length = 0;

  await startHandler(
    {
      body: {
        scheduledStartAt: '',
        sourceCutoffAt: '',
        triggerType: 'unsupported'
      },
      headers: {
        'x-player-role': 'admin'
      }
    },
    response,
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors[0] instanceof ApiError, true);
  assert.equal(nextErrors[0].errorCode, 'validation_failed');

  nextErrors.length = 0;

  await startHandler(
    {
      body: {
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled'
      },
      headers: {
        'x-player-role': 'admin'
      }
    },
    response,
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors[0] instanceof ApiError, true);
  assert.equal(nextErrors[0].errorCode, 'dataset_refresh_internal_error');
});

test('status controller validates missing refreshRunId values before reaching the repository', () => {
  const refreshErrorMapper = createRefreshErrorMapper();
  const refreshResponseMapper = createRefreshResponseMapper();
  const nextErrors = [];
  const response = createResponseRecorder();
  const statusHandler = createGetDailyRefreshRunStatusHandler({
    datasetPublicationService: {
      getActiveDataset() {
        throw new Error('should not run');
      }
    },
    datasetRefreshMetricsService: {
      evaluate() {
        throw new Error('should not run');
      }
    },
    refreshErrorMapper,
    refreshResponseMapper,
    refreshRunAuditService: {
      getRun() {
        throw new Error('should not run');
      }
    }
  });

  statusHandler(
    {
      headers: {
        'x-player-role': 'admin'
      },
      params: {
        refreshRunId: '   '
      }
    },
    response,
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors[0] instanceof ApiError, true);
  assert.equal(nextErrors[0].errorCode, 'missing_required_field');
});

test('start controller forwards overlap conflicts when another refresh run is still in progress', async () => {
  const refreshErrorMapper = createRefreshErrorMapper();
  const refreshResponseMapper = createRefreshResponseMapper();
  const nextErrors = [];
  const response = createResponseRecorder();
  const startHandler = createStartDailyRefreshRunHandler({
    refreshErrorMapper,
    refreshResponseMapper,
    refreshRunAuditService: {
      createRun() {
        throw new ApiError({
          errorCode: 'dataset_refresh_run_in_progress',
          message: 'Refresh run refresh-existing is still in progress.',
          status: 409
        });
      }
    },
    scheduledDatasetRefreshJob: {
      async run() {}
    }
  });

  await startHandler(
    {
      body: {
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled'
      },
      headers: {
        'x-player-role': 'admin'
      }
    },
    response,
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors.length, 1);
  assert.equal(nextErrors[0] instanceof ApiError, true);
  assert.equal(nextErrors[0].status, 409);
  assert.equal(nextErrors[0].errorCode, 'dataset_refresh_run_in_progress');
});
