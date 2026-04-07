/* Purpose: Cover UC-15 access middleware and controller branches for participant, guest, admin, and error paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPowerupFeedbackController } from '../../src/api/matchPowerups/powerupFeedbackController.js';
import { createRequireMatchFeedbackAccess } from '../../src/api/matchPowerups/requireMatchFeedbackAccess.js';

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
  feedbackHasMatchParticipant = () => false,
  guestById = {},
  sessionsById = {}
} = {}) {
  return createRequireMatchFeedbackAccess({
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
    powerupFeedbackService: {
      hasMatchParticipant: feedbackHasMatchParticipant
    }
  });
}

test('UC-15 access middleware enforces authentication and participant restrictions', async () => {
  const requireMatchFeedbackAccess = createAccessMiddleware({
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

  const noAuthRequest = {
    headers: {},
    params: {
      matchId: 'match-1'
    }
  };
  const noAuthError = await runMiddleware(requireMatchFeedbackAccess(), noAuthRequest);
  assert.equal(noAuthError.status, 401);

  const invalidSessionRequest = {
    headers: {
      'x-session-id': 'session-missing'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const invalidSessionError = await runMiddleware(requireMatchFeedbackAccess(), invalidSessionRequest);
  assert.equal(invalidSessionError.status, 401);

  const unsupportedRoleRequest = {
    headers: {
      'x-session-id': 'session-unsupported'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const unsupportedRoleError = await runMiddleware(requireMatchFeedbackAccess(), unsupportedRoleRequest);
  assert.equal(unsupportedRoleError.status, 403);

  const outsiderRequest = {
    headers: {
      'x-match-participant-id': 'account:registered-1',
      'x-session-id': 'session-registered'
    },
    params: {
      matchId: 'match-1'
    }
  };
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
    outsiderRequest
  );
  assert.equal(outsiderError.status, 403);

  const guestInvalidRequest = {
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-player-role': 'registered_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const guestInvalidError = await runMiddleware(requireMatchFeedbackAccess(), guestInvalidRequest);
  assert.equal(guestInvalidError.status, 401);

  const guestWithoutSessionIdError = await runMiddleware(requireMatchFeedbackAccess(), {
    headers: {
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(guestWithoutSessionIdError.status, 401);
});

test('UC-15 access middleware supports registered, guest, and admin review callers', async () => {
  const requireMatchFeedbackAccess = createAccessMiddleware({
    activationHasMatchParticipant: ({ participantId }) =>
      participantId === 'account:registered-1' || participantId === 'guest:guest-1',
    guestById: {
      'guest-1': {
        guestSessionId: 'guest-1',
        status: 'active'
      }
    },
    feedbackHasMatchParticipant: ({ participantId }) => participantId === 'account:registered-1',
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
    }
  });

  const adminMissingReviewModeRequest = {
    headers: {
      'x-session-id': 'session-admin'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const adminMissingReviewModeError = await runMiddleware(
    requireMatchFeedbackAccess({ allowAdminReview: true }),
    adminMissingReviewModeRequest
  );
  assert.equal(adminMissingReviewModeError.status, 403);

  const adminWithoutAllowRequest = {
    headers: {
      'x-feedback-review-mode': 'admin',
      'x-session-id': 'session-admin'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const adminWithoutAllowError = await runMiddleware(
    requireMatchFeedbackAccess(),
    adminWithoutAllowRequest
  );
  assert.equal(adminWithoutAllowError.status, 403);

  const adminWithReviewModeRequest = {
    headers: {
      'x-feedback-review-mode': 'admin',
      'x-session-id': 'session-admin'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const adminWithReviewModeError = await runMiddleware(
    requireMatchFeedbackAccess({ allowAdminReview: true }),
    adminWithReviewModeRequest
  );
  assert.equal(adminWithReviewModeError, null);
  assert.equal(adminWithReviewModeRequest.matchFeedbackActor.role, 'admin');
  assert.equal(adminWithReviewModeRequest.matchFeedbackActor.participantId, null);

  const registeredParticipantRequest = {
    headers: {
      'x-match-participant-id': 'account:different',
      'x-session-id': 'session-registered'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const registeredParticipantError = await runMiddleware(
    requireMatchFeedbackAccess(),
    registeredParticipantRequest
  );
  assert.equal(registeredParticipantError, null);
  assert.equal(
    registeredParticipantRequest.matchFeedbackActor.participantId,
    'account:registered-1'
  );

  const guestParticipantRequest = {
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-match-participant-id': 'guest:guest-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  const guestParticipantError = await runMiddleware(
    requireMatchFeedbackAccess(),
    guestParticipantRequest
  );
  assert.equal(guestParticipantError, null);
  assert.equal(guestParticipantRequest.matchFeedbackActor.participantId, 'guest:guest-1');
});

test('UC-15 controller returns history, reconnect summary, and fallback recovery responses', async () => {
  const controller = createPowerupFeedbackController({
    matchPowerupActivationService: {},
    powerupFeedbackService: {
      getHistory() {
        return [
          {
            feedbackOutcomeId: 'feedback-1',
            historyEntryId: 'history-1'
          }
        ];
      },
      getReconnectSummary({ participantId, stateVersion }) {
        return {
          matchId: 'match-1',
          participantId,
          resyncStatus: 'complete',
          stateSnapshot: {},
          summaries: [
            {
              authoritativeStateVersion: stateVersion,
              feedbackOutcomeId: 'feedback-1',
              historyEntryId: 'history-1'
            }
          ]
        };
      },
      recoverFeedback() {
        return {
          authoritativeStateVersion: 1,
          fallbackNoticeText: 'notice',
          feedbackOutcomeId: 'feedback-1',
          outcomeType: 'fallback_recovered',
          refreshStatus: 'reconciled',
          stalePresentationCleared: true,
          stateSnapshot: {},
          summaryMessage: 'summary'
        };
      }
    }
  });
  const nextCalls = [];
  const response = createMockResponse();

  await controller.getFeedbackHistory(
    {
      params: {
        matchId: 'match-1'
      }
    },
    response,
    (error) => nextCalls.push(error)
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.payload.entries.length, 1);

  const reconnectResponse = createMockResponse();
  await controller.getReconnectSummary(
    {
      matchFeedbackActor: {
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

  const recoverResponse = createMockResponse();
  await controller.recoverFeedback(
    {
      body: {
        failureReason: 'malformed_payload'
      },
      matchFeedbackActor: {
        participantId: 'account:registered-1'
      },
      params: {
        feedbackOutcomeId: 'feedback-1',
        matchId: 'match-1'
      }
    },
    recoverResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(recoverResponse.statusCode, 200);
  assert.equal(recoverResponse.payload.refreshStatus, 'reconciled');
  assert.deepEqual(nextCalls, []);
});

test('UC-15 controller reports validation and not-found errors through next()', async () => {
  const controller = createPowerupFeedbackController({
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      }
    },
    powerupFeedbackService: {
      getHistory() {
        throw new Error('history failed');
      },
      getReconnectSummary() {
        return {
          matchId: 'match-1',
          participantId: 'account:registered-1',
          resyncStatus: 'complete',
          stateSnapshot: {},
          summaries: []
        };
      },
      recoverFeedback() {
        return null;
      }
    }
  });

  const historyErrors = [];
  await controller.getFeedbackHistory(
    {
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => historyErrors.push(error)
  );
  assert.equal(historyErrors[0].message, 'history failed');

  const reconnectErrors = [];
  await controller.getReconnectSummary(
    {
      matchFeedbackActor: null,
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => reconnectErrors.push(error)
  );
  assert.equal(reconnectErrors[0].status, 403);

  const invalidReasonErrors = [];
  await controller.recoverFeedback(
    {
      body: {
        failureReason: 'invalid'
      },
      matchFeedbackActor: {
        participantId: 'account:registered-1'
      },
      params: {
        feedbackOutcomeId: 'feedback-1',
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => invalidReasonErrors.push(error)
  );
  assert.equal(invalidReasonErrors[0].status, 400);

  const missingActorErrors = [];
  await controller.recoverFeedback(
    {
      body: {
        failureReason: 'malformed_payload'
      },
      matchFeedbackActor: null,
      params: {
        feedbackOutcomeId: 'feedback-1',
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => missingActorErrors.push(error)
  );
  assert.equal(missingActorErrors[0].status, 403);

  const missingOutcomeErrors = [];
  await controller.recoverFeedback(
    {
      body: {
        failureReason: 'malformed_payload'
      },
      matchFeedbackActor: {
        participantId: 'account:registered-1'
      },
      params: {
        feedbackOutcomeId: 'feedback-missing',
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => missingOutcomeErrors.push(error)
  );
  assert.equal(missingOutcomeErrors[0].status, 404);
});
