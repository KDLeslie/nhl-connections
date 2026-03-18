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

test('turn submission controller forwards schema errors through next with ApiError metadata', async () => {
  const controller = createTurnSubmissionController({
    connectionValidationService: {
      submitConnection() {
        throw new Error('should not be called');
      }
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
  const controller = createTurnSubmissionController({
    connectionValidationService: {
      submitConnection(input) {
        return {
          body: {
            echoed: input.submissionId
          },
          status: 202
        };
      }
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

test('turn submission controller forwards service exceptions through next', async () => {
  const controller = createTurnSubmissionController({
    connectionValidationService: {
      submitConnection() {
        throw new Error('submit boom');
      }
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
