/* Purpose: Close UC-44 controller invalid-request coverage branches for retry/cancel/operational-signal endpoints. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createOperationalSignalsController } from '../../src/api/operationalSignalsController.js';
import { createSubmissionCancelController } from '../../src/api/submissionCancelController.js';
import { createSubmissionRetryController } from '../../src/api/submissionRetryController.js';

function createMockResponse() {
  return {
    json() {
      throw new Error('response.json should not be called for invalid request paths');
    },
    status() {
      throw new Error('response.status should not be called for invalid request paths');
    }
  };
}

function assertInvalidRequestError(error, expectedErrorCode) {
  assert.equal(error instanceof ApiError, true);
  assert.equal(error.status, 400);
  assert.equal(error.errorCode, expectedErrorCode);
  assert.deepEqual(
    error.fieldErrors.map((fieldError) => fieldError.field).sort(),
    ['matchId', 'submissionId']
  );
}

test('operational signals controller forwards invalid request errors and skips service execution', () => {
  let serviceInvoked = false;
  const controller = createOperationalSignalsController({
    playerSubmissionValidationService: {
      getSubmissionSignals() {
        serviceInvoked = true;
        return {
          body: {},
          status: 200
        };
      }
    }
  });

  let forwardedError = null;
  controller.get(
    {
      params: {
        matchId: '   ',
        submissionId: ''
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(serviceInvoked, false);
  assertInvalidRequestError(forwardedError, 'invalid_operational_signals_request');
});

test('submission cancel controller forwards invalid request errors and skips service execution', () => {
  let serviceInvoked = false;
  const controller = createSubmissionCancelController({
    playerSubmissionValidationService: {
      cancelSubmission() {
        serviceInvoked = true;
        return {
          body: {},
          status: 200
        };
      }
    }
  });

  let forwardedError = null;
  controller.cancel(
    {
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: '',
        submissionId: '   '
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(serviceInvoked, false);
  assertInvalidRequestError(forwardedError, 'invalid_submission_cancel_request');
});

test('submission cancel controller returns service response on valid input', () => {
  const controller = createSubmissionCancelController({
    playerSubmissionValidationService: {
      cancelSubmission() {
        return {
          body: { status: 'cancelled' },
          status: 202
        };
      }
    }
  });

  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
    }
  };
  let forwardedError = null;
  controller.cancel(
    {
      matchParticipant: { participantId: 'participant-1' },
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    response,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(forwardedError, null);
  assert.equal(response.statusCode, 202);
  assert.deepEqual(response.body, { status: 'cancelled' });
});

test('submission retry controller forwards invalid request errors and skips service execution', () => {
  let serviceInvoked = false;
  const controller = createSubmissionRetryController({
    playerSubmissionValidationService: {
      getRetryStatus() {
        serviceInvoked = true;
        return {
          body: {},
          status: 200
        };
      }
    }
  });

  let forwardedError = null;
  controller.getStatus(
    {
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: '',
        submissionId: ''
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(serviceInvoked, false);
  assertInvalidRequestError(forwardedError, 'invalid_retry_status_request');
});
