/* Purpose: Cover UC-06 turn submission and disambiguation controller edge branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTurnDisambiguateController } from '../../src/api/controllers/turnDisambiguateController.js';
import { createTurnSubmissionController } from '../../src/api/controllers/turnSubmissionController.js';
import { createMockResponse } from '../helpers/mock-http.js';

function createRequest(overrides = {}) {
  return {
    body: {},
    matchParticipant: {
      participantId: 'participant-1'
    },
    params: {
      matchId: 'match-1',
      submissionId: 'submission-1'
    },
    ...overrides
  };
}

function createController(connectionValidationService, overrides = {}) {
  return createTurnSubmissionController({
    connectionValidationService,
    timeoutRealtimeService: overrides.timeoutRealtimeService ?? {
      publishResolved() {
        return null;
      }
    },
    timeoutResolutionService: overrides.timeoutResolutionService ?? {
      resolveTimeout() {
        return {
          timeoutResult: null
        };
      }
    },
    turnTimerService: overrides.turnTimerService ?? {
      ensureTurnTimer() {
        return {
          expiresAt: '2099-01-01T00:00:00.000Z',
          serverTimestamp: '2026-03-24T00:00:00.000Z'
        };
      },
      isSubmissionBeforeExpiry() {
        return true;
      }
    }
  });
}

test('turn submission controller forwards schema errors through next with ApiError metadata', async () => {
  const controller = createController({
    submitConnection() {
      throw new Error('should not be called');
    }
  });

  let forwardedError = null;
  await controller.submit(createRequest(), createMockResponse(), (error) => {
    forwardedError = error;
  });

  assert.equal(forwardedError?.errorCode, 'invalid_connection_submission');
  assert.equal(forwardedError?.status, 400);
});

test('turn submission controller returns service responses for valid submissions', async () => {
  const controller = createController({
    submitConnection(input) {
      return {
        body: {
          echoed: input.submissionId
        },
        status: 202
      };
    }
  });
  const response = createMockResponse();

  await controller.submit(
    createRequest({
      body: {
        submissionId: 'submission-valid',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }
    }),
    response,
    () => {}
  );

  assert.equal(response.statusCode, 202);
  assert.equal(response._getJSONData().echoed, 'submission-valid');
});

test('turn submission controller forwards optional submittedCanonicalPlayerId to the validation service', async () => {
  let receivedInput = null;
  const controller = createController({
    submitConnection(input) {
      receivedInput = input;
      return {
        body: {
          validationStatus: 'accepted'
        },
        status: 202
      };
    }
  });
  const response = createMockResponse();

  await controller.submit(
    createRequest({
      body: {
        submissionId: 'submission-valid-canonical',
        submittedCanonicalPlayerId: '8475786',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-1'
      }
    }),
    response,
    () => {}
  );

  assert.equal(receivedInput?.submittedCanonicalPlayerId, '8475786');
  assert.equal(response.statusCode, 202);
});

test('turn submission controller forwards service exceptions through next', async () => {
  const controller = createController({
    submitConnection() {
      throw new Error('submit boom');
    }
  });
  let forwardedError = null;

  await controller.submit(
    createRequest({
      body: {
        submissionId: 'submission-valid',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }
    }),
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );

  assert.match(String(forwardedError?.message), /submit boom/u);
});

test('turn submission controller resolves timeout for expired submissions and returns 409 timeout payload', async () => {
  let publishedResult = null;
  const controller = createController(
    {
      submitConnection() {
        throw new Error('validation should not run after timeout');
      }
    },
    {
      timeoutRealtimeService: {
        publishResolved(result) {
          publishedResult = result;
          return null;
        }
      },
      timeoutResolutionService: {
        resolveTimeout() {
          return {
            timeoutResult: {
              matchId: 'match-1',
              outcome: 'eliminated',
              participantId: 'participant-1',
              reason: 'timeout',
              resolvedAt: '2026-03-24T00:00:00.000Z',
              winnerParticipantId: null
            }
          };
        }
      },
      turnTimerService: {
        ensureTurnTimer() {
          return {
            expiresAt: '2026-03-24T00:00:00.000Z',
            serverTimestamp: '2026-03-24T00:00:01.000Z'
          };
        },
        isSubmissionBeforeExpiry() {
          return false;
        }
      }
    }
  );
  const response = createMockResponse();

  await controller.submit(
    createRequest({
      body: {
        submissionId: 'submission-expired',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }
    }),
    response,
    () => {}
  );

  assert.equal(response.statusCode, 409);
  assert.equal(response._getJSONData().validationStatus, 'timeout');
  assert.equal(publishedResult?.reason, 'timeout');
});

test('turn disambiguate controller rejects missing or non-string candidate ids', async () => {
  const controller = createTurnDisambiguateController({
    connectionValidationService: {
      resolveAmbiguousSubmission() {
        throw new Error('should not be called');
      }
    }
  });
  let forwardedError = null;

  await controller.submitResolution(
    createRequest({
      body: {
        candidateId: 123
      }
    }),
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );

  assert.equal(forwardedError?.errorCode, 'invalid_disambiguation_resolution');
  assert.equal(forwardedError?.status, 400);
});

test('turn disambiguate controller trims candidate ids and returns service response', async () => {
  let receivedCandidateId = null;
  const controller = createTurnDisambiguateController({
    connectionValidationService: {
      resolveAmbiguousSubmission({ candidateId }) {
        receivedCandidateId = candidateId;
        return {
          body: {
            validationStatus: 'accepted'
          },
          status: 202
        };
      }
    }
  });
  const response = createMockResponse();

  await controller.submitResolution(
    createRequest({
      body: {
        candidateId: '  candidate-1  '
      }
    }),
    response,
    () => {}
  );

  assert.equal(receivedCandidateId, 'candidate-1');
  assert.equal(response.statusCode, 202);
  assert.equal(response._getJSONData().validationStatus, 'accepted');
});

test('turn disambiguate controller forwards service failures through next', async () => {
  const controller = createTurnDisambiguateController({
    connectionValidationService: {
      resolveAmbiguousSubmission() {
        throw new Error('resolve boom');
      }
    }
  });
  let forwardedError = null;

  await controller.submitResolution(
    createRequest({
      body: {
        candidateId: 'candidate-1'
      }
    }),
    createMockResponse(),
    (error) => {
      forwardedError = error;
    }
  );

  assert.match(String(forwardedError?.message), /resolve boom/u);
});
