/* Purpose: Cover UC-07 turn guess controller and requireSession wrapper branches for request validation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTurnGuessesController } from '../../src/api/controllers/turnGuessesController.js';
import { createRequireSession } from '../../src/api/middleware/requireSession.js';

test('turnGuessesController submits valid payloads and forwards status/body to the response', async () => {
  const controller = createTurnGuessesController({
    turnGuessService: {
      async submitGuess() {
        return {
          body: {
            serverTimestamp: '2026-03-20T18:00:00.000Z',
            status: 'accepted'
          },
          status: 200
        };
      }
    }
  });

  let statusCode = null;
  let jsonBody = null;
  const response = {
    json(payload) {
      jsonBody = payload;
    },
    status(nextStatusCode) {
      statusCode = nextStatusCode;
      return this;
    }
  };

  await controller.submit(
    {
      body: {
        inputText: 'Leon Draisaitl'
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1',
        turnId: 'turn-1'
      }
    },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(statusCode, 200);
  assert.deepEqual(jsonBody, {
    serverTimestamp: '2026-03-20T18:00:00.000Z',
    status: 'accepted'
  });
});

test('turnGuessesController rejects missing inputText and forwards service errors to next', async () => {
  const invalidController = createTurnGuessesController({
    turnGuessService: {
      async submitGuess() {
        return {
          body: {},
          status: 200
        };
      }
    }
  });

  let invalidError = null;
  await invalidController.submit(
    {
      body: {},
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1',
        turnId: 'turn-1'
      }
    },
    {
      json() {},
      status() {
        return this;
      }
    },
    (error) => {
      invalidError = error;
    }
  );
  assert.equal(invalidError.errorCode, 'invalid_turn_guess_input');

  const runtimeError = new Error('boom');
  const throwingController = createTurnGuessesController({
    turnGuessService: {
      async submitGuess() {
        throw runtimeError;
      }
    }
  });
  let capturedRuntimeError = null;
  await throwingController.submit(
    {
      body: {
        inputText: 'Leon Draisaitl'
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1',
        turnId: 'turn-1'
      }
    },
    {
      json() {},
      status() {
        return this;
      }
    },
    (error) => {
      capturedRuntimeError = error;
    }
  );
  assert.equal(capturedRuntimeError, runtimeError);
});

test('requireSession delegates turn guess session checks to the shared match auth guard', () => {
  const middleware = () => 'ok';
  const requireSession = createRequireSession({
    matchSubmissionAuthGuard: {
      requireActiveParticipant() {
        return middleware;
      }
    }
  });

  assert.equal(requireSession.forTurnGuessSubmission(), middleware);
});
