/* Purpose: Close remaining UC-44 auth-guard not-found and invalid-session branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createUc44SignalAccessGuard } from '../../src/api/middleware/uc44SignalAccessGuard.js';
import { createUc44SubmissionAuthGuard } from '../../src/api/middleware/uc44SubmissionAuthGuard.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';

function runMiddleware(middleware, request) {
  let forwardedError = null;
  middleware(request, createMockResponse(), (error) => {
    forwardedError = error ?? null;
  });
  return forwardedError;
}

test('uc44 signal access guard forwards submission-not-found errors', () => {
  const guard = createUc44SignalAccessGuard({
    matchRuntimeService: {
      getSubmission() {
        return null;
      }
    }
  });
  const request = createMockRequest();
  request.params = {
    matchId: 'match-uc44',
    submissionId: 'submission-missing'
  };

  const error = runMiddleware(guard.requireSubmissionAccess(), request);
  assert.equal(error instanceof ApiError, true);
  assert.equal(error.status, 404);
  assert.equal(error.errorCode, 'submission_not_found');
  assert.match(error.message, /submission-missing/u);
});

test('uc44 submission auth guard rejects invalid registered sessions and invalid guest sessions', () => {
  const guard = createUc44SubmissionAuthGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'session-invalid-role') {
          return {
            accountId: 'account-1',
            role: 'admin',
            status: 'active'
          };
        }
        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-ended') {
          return {
            role: 'guest_user',
            status: 'ended'
          };
        }
        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        throw new Error('authorizeParticipantActor should not be called in invalid-session branches');
      }
    }
  });

  const registeredRequest = createMockRequest({
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-invalid-role'
    }
  });
  registeredRequest.params = {
    matchId: 'match-uc44'
  };
  const registeredError = runMiddleware(guard.requireActiveParticipant(), registeredRequest);
  assert.equal(registeredError instanceof ApiError, true);
  assert.equal(registeredError.status, 401);
  assert.equal(registeredError.errorCode, 'match_session_invalid');
  assert.match(registeredError.message, /registered match session/u);

  const guestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-ended',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    }
  });
  guestRequest.params = {
    matchId: 'match-uc44'
  };
  const guestError = runMiddleware(guard.requireActiveParticipant(), guestRequest);
  assert.equal(guestError instanceof ApiError, true);
  assert.equal(guestError.status, 401);
  assert.equal(guestError.errorCode, 'match_session_invalid');
  assert.match(guestError.message, /guest match session/u);
});

test('uc44 submission auth guard signal viewer requires participant id for non-admin actors', () => {
  let authorizeCalls = 0;
  const guard = createUc44SubmissionAuthGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessionId === 'session-registered'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              status: 'active'
            }
          : null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        authorizeCalls += 1;
      }
    }
  });

  const request = createMockRequest({
    headers: {
      'x-session-id': 'session-registered'
    }
  });
  request.params = {
    matchId: 'match-uc44'
  };

  const error = runMiddleware(guard.requireSignalViewer(), request);
  assert.equal(error instanceof ApiError, true);
  assert.equal(error.status, 403);
  assert.equal(error.errorCode, 'match_submission_forbidden');
  assert.match(error.message, /participant identifier is required/u);
  assert.equal(authorizeCalls, 0);
});

test('uc44 submission auth guard accepts active guest participants', () => {
  let authorizeCalls = 0;
  const guard = createUc44SubmissionAuthGuard({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return guestSessionId === 'guest-active'
          ? {
              guestSessionId,
              role: 'guest_user',
              status: 'active'
            }
          : null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        authorizeCalls += 1;
      }
    }
  });

  const request = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-active',
      'x-player-role': 'guest_user',
      'x-match-participant-id': 'participant-guest'
    }
  });
  request.params = {
    matchId: 'match-guest'
  };

  const error = runMiddleware(guard.requireActiveParticipant(), request);
  assert.equal(error, null);
  assert.equal(authorizeCalls, 1);
  assert.equal(request.matchActor.role, 'guest_user');
  assert.equal(request.matchParticipant.participantId, 'participant-guest');
});

test('uc44 submission auth guard requires participant id for active sessions', () => {
  const guard = createUc44SubmissionAuthGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        return sessionId === 'session-active'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              status: 'active'
            }
          : null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        throw new Error('authorizeParticipantActor should not be called without participant id');
      }
    }
  });

  const request = createMockRequest({
    headers: {
      'x-session-id': 'session-active'
    }
  });
  request.params = {
    matchId: 'match-uc44'
  };

  const error = runMiddleware(guard.requireActiveParticipant(), request);
  assert.equal(error instanceof ApiError, true);
  assert.equal(error.status, 403);
  assert.equal(error.errorCode, 'match_submission_forbidden');
});
