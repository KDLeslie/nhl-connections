/* Purpose: Cover UC-16 opponent usage access middleware and controller branches for participant, guest, admin, and error paths. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { createOpponentPowerupUsageController } from '../../src/api/matchPowerups/opponentPowerupUsageController.js';
import { createRequireOpponentUsageAccess } from '../../src/api/matchPowerups/requireOpponentUsageAccess.js';

function createMockResponse() {
  const response = {
    payload: null,
    statusCode: null
  };

  response.status = (statusCode) => {
    response.statusCode = statusCode;
    return response;
  };

  response.json = (payload) => {
    response.payload = payload;
    return response;
  };

  return response;
}

function runMiddleware(middleware, request) {
  return new Promise((resolve) => {
    middleware(request, {}, (error) => {
      resolve(error ?? null);
    });
  });
}

function createAccessMiddleware({
  activationHasMatchParticipant = () => false,
  guestById = {},
  sessionsById = {},
  usageHasMatchParticipant = () => false
} = {}) {
  return createRequireOpponentUsageAccess({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessionsById[sessionId] ?? null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return guestById[guestSessionId] ?? null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant: activationHasMatchParticipant
    },
    opponentPowerupUsageService: {
      hasMatchParticipant: usageHasMatchParticipant
    }
  });
}

test('UC-16 access middleware enforces authentication and participant restrictions', async () => {
  const requireOpponentUsageAccess = createAccessMiddleware({
    activationHasMatchParticipant: ({ participantId }) => participantId === 'account:registered-1',
    guestById: {
      'guest-1': {
        guestSessionId: 'guest-1',
        status: 'active'
      }
    },
    sessionsById: {
      'session-admin': {
        accountId: 'admin-1',
        role: 'admin',
        status: 'active'
      },
      'session-registered': {
        accountId: 'registered-1',
        role: 'registered_user',
        status: 'active'
      },
      'session-unsupported': {
        accountId: 'service-1',
        role: 'backend_service',
        status: 'active'
      }
    }
  });

  const noAuthError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {},
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(noAuthError.status, 401);

  const invalidSessionError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {
      'x-session-id': 'session-missing'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(invalidSessionError.status, 401);

  const unsupportedRoleError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {
      'x-session-id': 'session-unsupported'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(unsupportedRoleError.status, 403);

  const outsiderError = await runMiddleware(
    createAccessMiddleware({
      sessionsById: {
        'session-registered': {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        }
      }
    })(),
    {
      headers: {
        'x-match-participant-id': 'account:registered-1',
        'x-session-id': 'session-registered'
      },
      params: {
        matchId: 'match-1'
      }
    }
  );
  assert.equal(outsiderError.status, 403);

  const invalidGuestError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-player-role': 'registered_user'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(invalidGuestError.status, 401);

  const guestWithoutSessionIdError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(guestWithoutSessionIdError.status, 401);
});

test('UC-16 access middleware supports registered, guest, and admin-review callers', async () => {
  const requireOpponentUsageAccess = createAccessMiddleware({
    activationHasMatchParticipant: ({ participantId }) =>
      participantId === 'account:registered-1' || participantId === 'guest:guest-1',
    guestById: {
      'guest-1': {
        guestSessionId: 'guest-1',
        status: 'active'
      }
    },
    sessionsById: {
      'session-admin': {
        accountId: 'admin-1',
        role: 'admin',
        status: 'active'
      },
      'session-registered': {
        accountId: 'registered-1',
        role: 'registered_user',
        status: 'active'
      }
    },
    usageHasMatchParticipant: ({ participantId }) => participantId === 'account:registered-1'
  });

  const adminMissingReviewModeError = await runMiddleware(
    requireOpponentUsageAccess({ allowAdminReview: true }),
    {
      headers: {
        'x-session-id': 'session-admin'
      },
      params: {
        matchId: 'match-1'
      }
    }
  );
  assert.equal(adminMissingReviewModeError.status, 403);

  const adminWithoutAllowError = await runMiddleware(requireOpponentUsageAccess(), {
    headers: {
      'x-opponent-usage-review-mode': 'admin',
      'x-session-id': 'session-admin'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(adminWithoutAllowError.status, 403);

  const adminRequest = {
    headers: {
      'x-opponent-usage-review-mode': 'admin',
      'x-session-id': 'session-admin'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const adminWithReviewError = await runMiddleware(
    requireOpponentUsageAccess({ allowAdminReview: true }),
    adminRequest
  );
  assert.equal(adminWithReviewError, null);
  assert.equal(adminRequest.opponentUsageActor.role, 'admin');
  assert.equal(adminRequest.opponentUsageActor.participantId, null);

  const registeredRequest = {
    headers: {
      'x-match-participant-id': 'account:different',
      'x-session-id': 'session-registered'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const registeredError = await runMiddleware(requireOpponentUsageAccess(), registeredRequest);
  assert.equal(registeredError, null);
  assert.equal(registeredRequest.opponentUsageActor.participantId, 'account:registered-1');

  const guestRequest = {
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-match-participant-id': 'guest:guest-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const guestError = await runMiddleware(requireOpponentUsageAccess(), guestRequest);
  assert.equal(guestError, null);
  assert.equal(guestRequest.opponentUsageActor.participantId, 'guest:guest-1');
});

test('UC-16 controller returns review records and reconnect summary responses', async () => {
  const controller = createOpponentPowerupUsageController({
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return {
          state: {
            board: 'live'
          },
          stateVersion: 3
        };
      }
    },
    opponentPowerupUsageService: {
      getReconnectSummary({ participantId, stateVersion }) {
        return {
          matchId: 'match-1',
          participantId,
          resyncStatus: 'complete',
          stateSnapshot: {
            board: 'live'
          },
          summaries: [
            {
              authoritativeStateVersion: stateVersion,
              usageOutcomeId: 'usage-1'
            }
          ]
        };
      },
      getReviewRecords() {
        return [
          {
            reviewRecordId: 'review-1',
            usageOutcomeId: 'usage-1'
          }
        ];
      }
    }
  });

  const reviewResponse = createMockResponse();
  const reconnectResponse = createMockResponse();
  const nextCalls = [];

  await controller.getReviewRecords(
    {
      params: {
        matchId: 'match-1'
      }
    },
    reviewResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(reviewResponse.statusCode, 200);
  assert.equal(reviewResponse.payload.entries.length, 1);

  await controller.getReconnectSummary(
    {
      opponentUsageActor: {
        participantId: 'account:registered-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    reconnectResponse,
    (error) => nextCalls.push(error)
  );

  assert.equal(reconnectResponse.statusCode, 200);
  assert.equal(reconnectResponse.payload.participantId, 'account:registered-1');
  assert.deepEqual(nextCalls, []);
});

test('UC-16 controller routes validation and service failures through next()', async () => {
  const controller = createOpponentPowerupUsageController({
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      }
    },
    opponentPowerupUsageService: {
      getReconnectSummary() {
        throw new Error('reconnect failed');
      },
      getReviewRecords() {
        throw new Error('review failed');
      }
    }
  });

  const reviewErrors = [];
  await controller.getReviewRecords(
    {
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => reviewErrors.push(error)
  );
  assert.equal(reviewErrors[0].message, 'review failed');

  const reconnectMissingParticipantErrors = [];
  await controller.getReconnectSummary(
    {
      opponentUsageActor: null,
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => reconnectMissingParticipantErrors.push(error)
  );
  assert.equal(reconnectMissingParticipantErrors[0].status, 403);

  const reconnectServiceErrors = [];
  await controller.getReconnectSummary(
    {
      opponentUsageActor: {
        participantId: 'account:registered-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => reconnectServiceErrors.push(error)
  );
  assert.equal(reconnectServiceErrors[0].message, 'reconnect failed');
});
