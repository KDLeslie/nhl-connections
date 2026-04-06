/* Purpose: Cover UC-45 submission schema and session auth middleware branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createSessionAuth } from '../../src/api/middleware/sessionAuth.js';
import {
  validateSubmissionParams,
  validateSubmissionRequest
} from '../../src/api/submissions/schema.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createPostSubmission } from '../../src/api/submissions/postSubmission.js';
import { createCancelSubmission } from '../../src/api/submissions/cancelSubmission.js';
import { createGetDependencyEvaluation } from '../../src/api/submissions/getDependencyEvaluation.js';
import { ApiError } from '../../src/api/error-handler.js';

function createClock() {
  return {
    now: () => new Date('2026-03-27T18:00:00.000Z')
  };
}

function runMiddleware(middleware, request) {
  const response = createMockResponse();
  return new Promise((resolve, reject) => {
    middleware(request, response, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve({ request, response });
      }
    });
  });
}

test('submission schema validates required fields and canonical ids', () => {
  const invalid = validateSubmissionRequest({
    submissionId: ' ',
    submittedPlayerText: '',
    turnId: ''
  });
  const invalidCanonical = validateSubmissionRequest({
    submissionId: 'submission-1',
    submittedCanonicalPlayerId: 'bad id!',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  const nonStringCanonical = validateSubmissionRequest({
    submissionId: 'submission-1',
    submittedCanonicalPlayerId: 123,
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  const valid = validateSubmissionRequest({
    submissionId: 'submission-2',
    submittedCanonicalPlayerId: '8477934',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  const blankCanonical = validateSubmissionRequest({
    submissionId: 'submission-3',
    submittedCanonicalPlayerId: '   ',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(invalid.isValid, false);
  assert.equal(invalid.fieldErrors.length, 3);
  assert.equal(invalidCanonical.isValid, false);
  assert.equal(nonStringCanonical.isValid, false);
  assert.equal(valid.isValid, true);
  assert.equal(valid.input.submittedCanonicalPlayerId, '8477934');
  assert.equal('submittedCanonicalPlayerId' in blankCanonical.input, false);
});

test('submission params validation reports missing fields', () => {
  const missing = validateSubmissionParams({});
  const valid = validateSubmissionParams({
    matchId: 'match-1',
    submissionId: 'submission-1'
  });

  assert.equal(missing.isValid, false);
  assert.equal(valid.isValid, true);
  assert.equal(valid.input.matchId, 'match-1');
});

test('session auth enforces participant identity and supports admin access', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-1',
    currentPlayerId: '8478402',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: (sessionId) =>
        sessionId === 'session-1'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              sessionId,
              status: 'active'
            }
          : null
    },
    guestSessionModel: {
      findById: () => null
    },
    matchRuntimeService: runtime
  });

  const participantRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-1',
      'x-match-participant-id': 'participant-1'
    },
    url: '/api/matches/match-1/submissions'
  });
  participantRequest.params = {
    matchId: 'match-1'
  };

  await runMiddleware(guard.requireParticipant(), participantRequest);
  assert.equal(participantRequest.matchActor.role, 'registered_user');
  assert.equal(participantRequest.matchParticipant.participantId, 'participant-1');

  const adminRequest = createMockRequest({
    headers: {
      'x-player-role': 'admin'
    },
    url: '/api/matches/match-1/submissions'
  });
  adminRequest.params = {
    matchId: 'match-1'
  };

  await runMiddleware(guard.requireParticipant({ allowAdmin: true }), adminRequest);
  assert.equal(adminRequest.matchActor.role, 'admin');
});

test('session auth resolves guest sessions when role is guest_user', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-guest',
    currentPlayerId: '8478402',
    participants: [
      {
        guestSessionId: 'guest-session-1',
        participantId: 'participant-guest',
        role: 'guest_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: () => null
    },
    guestSessionModel: {
      findById: (guestSessionId) =>
        guestSessionId === 'guest-session-1'
          ? {
              guestSessionId,
              role: 'guest_user',
              status: 'active'
            }
          : null
    },
    matchRuntimeService: runtime
  });

  const request = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-session-1',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-guest/submissions'
  });
  request.params = { matchId: 'match-guest' };

  await runMiddleware(guard.requireParticipant(), request);
  assert.equal(request.matchActor.role, 'guest_user');
});

test('session auth rejects invalid guest sessions', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-guest-invalid',
    currentPlayerId: '8478402',
    participants: [
      {
        guestSessionId: 'guest-invalid',
        participantId: 'participant-guest',
        role: 'guest_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: () => null
    },
    guestSessionModel: {
      findById: () => ({
        guestSessionId: 'guest-invalid',
        role: 'guest_user',
        status: 'ended'
      })
    },
    matchRuntimeService: runtime
  });

  const request = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-invalid',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-guest-invalid/submissions'
  });
  request.params = { matchId: 'match-guest-invalid' };

  await assert.rejects(
    runMiddleware(guard.requireParticipant(), request),
    (error) => {
      assert.equal(error instanceof ApiError, true);
      assert.equal(error.status, 401);
      assert.equal(error.errorCode, 'match_session_invalid');
      return true;
    }
  );
});

test('session auth rejects missing participant for registered actor after session resolution', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-missing-participant',
    currentPlayerId: '8478402',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: (sessionId) =>
        sessionId === 'session-1'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              sessionId,
              status: 'active'
            }
          : null
    },
    guestSessionModel: {
      findById: () => null
    },
    matchRuntimeService: runtime
  });

  const request = createMockRequest({
    url: '/api/matches/match-missing-participant/submissions'
  });
  let sessionReads = 0;
  const headers = {};
  Object.defineProperty(headers, 'x-session-id', {
    configurable: true,
    get() {
      sessionReads += 1;
      return sessionReads === 1 ? '' : 'session-1';
    }
  });
  request.headers = headers;
  request.params = { matchId: 'match-missing-participant' };

  await assert.rejects(
    runMiddleware(guard.requireParticipant(), request),
    (error) => {
      assert.equal(error instanceof ApiError, true);
      assert.equal(error.status, 403);
      assert.equal(error.errorCode, 'match_submission_forbidden');
      return true;
    }
  );
});

test('session auth rejects missing sessions and participant ids', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-2',
    currentPlayerId: '8478402',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: () => null
    },
    guestSessionModel: {
      findById: () => null
    },
    matchRuntimeService: runtime
  });

  const missingSession = createMockRequest({
    headers: {},
    url: '/api/matches/match-2/submissions'
  });
  missingSession.params = {
    matchId: 'match-2'
  };

  await assert.rejects(
    () => runMiddleware(guard.requireParticipant(), missingSession),
    (error) => error?.errorCode === 'match_session_invalid'
  );

  const missingParticipant = createMockRequest({
    headers: {
      'x-session-id': 'session-1'
    },
    url: '/api/matches/match-2/submissions'
  });
  missingParticipant.params = {
    matchId: 'match-2'
  };

  await assert.rejects(
    () => runMiddleware(guard.requireParticipant(), missingParticipant),
    (error) => error?.errorCode === 'match_submission_forbidden'
  );
});

test('session auth default branches cover registered fallback, guest fallback, and participant denial', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-auth-branches',
    currentPlayerId: '8478402',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        guestSessionId: 'guest-1',
        participantId: 'participant-guest',
        role: 'guest_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: (sessionId) =>
        sessionId === 'session-1'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              sessionId,
              status: 'active'
            }
          : null
    },
    guestSessionModel: {
      findById: (guestSessionId) =>
        guestSessionId === 'guest-1'
          ? {
              guestSessionId,
              role: 'guest_user',
              status: 'active'
            }
          : null
    },
    matchRuntimeService: runtime
  });

  const registeredActorRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-1'
    },
    url: '/api/matches/match-auth-branches/submissions'
  });
  registeredActorRequest.params = { matchId: 'match-auth-branches' };
  await runMiddleware(guard.requireActor(), registeredActorRequest);
  assert.equal(registeredActorRequest.matchActor.accountId, 'account-1');
  assert.equal(registeredActorRequest.matchParticipant, null);

  const guestActorRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-1',
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-auth-branches/submissions'
  });
  guestActorRequest.params = { matchId: 'match-auth-branches' };
  await runMiddleware(guard.requireActor(), guestActorRequest);
  assert.equal(guestActorRequest.matchActor.guestSessionId, 'guest-1');

  const mismatchedGuestRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-1'
    },
    url: '/api/matches/match-auth-branches/submissions'
  });
  mismatchedGuestRequest.params = { matchId: 'match-auth-branches' };
  await assert.rejects(
    runMiddleware(guard.requireActor(), mismatchedGuestRequest),
    (error) => error?.errorCode === 'match_session_invalid'
  );

  const forbiddenParticipantRequest = createMockRequest({
    headers: {
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-auth-branches/submissions'
  });
  forbiddenParticipantRequest.params = { matchId: 'match-auth-branches' };
  await assert.rejects(
    runMiddleware(guard.requireParticipant(), forbiddenParticipantRequest),
    (error) => error?.errorCode === 'match_submission_forbidden'
  );
});

test('session auth rejects inactive or non-player registered sessions', async () => {
  const runtime = createMatchRuntimeService({ clock: createClock() });
  runtime.createMatch({
    matchId: 'match-invalid-registered-session',
    currentPlayerId: '8478402',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: (sessionId) =>
        sessionId === 'session-ended'
          ? {
              accountId: 'account-1',
              role: 'registered_user',
              sessionId,
              status: 'revoked'
            }
          : {
              accountId: 'account-1',
              role: 'admin',
              sessionId,
              status: 'active'
            }
    },
    guestSessionModel: {
      findById: () => null
    },
    matchRuntimeService: runtime
  });

  const endedRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-ended'
    },
    url: '/api/matches/match-invalid-registered-session/submissions'
  });
  endedRequest.params = { matchId: 'match-invalid-registered-session' };

  await assert.rejects(
    runMiddleware(guard.requireActor(), endedRequest),
    (error) => error?.errorCode === 'match_session_invalid'
  );

  const wrongRoleRequest = createMockRequest({
    headers: {
      'x-session-id': 'session-admin'
    },
    url: '/api/matches/match-invalid-registered-session/submissions'
  });
  wrongRoleRequest.params = { matchId: 'match-invalid-registered-session' };

  await assert.rejects(
    runMiddleware(guard.requireActor(), wrongRoleRequest),
    (error) => error?.errorCode === 'match_session_invalid'
  );
});

test('session auth rejects guest-role requests that omit the guest session id', async () => {
  const guard = createSessionAuth({
    authenticatedSessionModel: {
      findById: () => null
    },
    guestSessionModel: {
      findById: () => null
    },
    matchRuntimeService: createMatchRuntimeService({ clock: createClock() })
  });

  const request = createMockRequest({
    headers: {
      'x-player-role': 'guest_user'
    },
    url: '/api/matches/match-guest-role-only/submissions'
  });
  request.params = { matchId: 'match-guest-role-only' };

  await assert.rejects(
    runMiddleware(guard.requireActor(), request),
    (error) => error?.errorCode === 'match_session_invalid'
  );
});

test('submission controllers forward invalid request errors', async () => {
  const postController = createPostSubmission({
    submissionValidationService: {
      submitSubmission() {
        return { status: 202, body: {} };
      }
    },
    timeoutRealtimeService: {
      publishResolved() {}
    },
    timeoutResolutionService: {
      resolveTimeout() {
        return { timeoutResult: {}, wasDuplicate: false };
      }
    },
    turnTimerService: {
      ensureTurnTimer() {
        return {
          expiresAt: '2026-03-27T18:00:00.000Z',
          serverTimestamp: '2026-03-27T18:00:01.000Z'
        };
      },
      isSubmissionBeforeExpiry() {
        return true;
      }
    }
  });

  const cancelController = createCancelSubmission({
    submissionValidationService: {
      cancelSubmission() {
        return { status: 200, body: {} };
      }
    }
  });

  const dependencyController = createGetDependencyEvaluation({
    dependencyPolicyService: {
      getEvaluation() {
        return null;
      }
    }
  });

  const invalidPostRequest = createMockRequest({
    body: {},
    method: 'POST',
    url: '/api/matches/match-1/submissions'
  });
  invalidPostRequest.params = { matchId: 'match-1' };
  invalidPostRequest.matchParticipant = { participantId: 'participant-1' };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        postController.post(invalidPostRequest, createMockResponse(), (error) =>
          error ? reject(error) : resolve()
        );
      }),
    (error) => error instanceof ApiError && error.errorCode === 'invalid_submission_request'
  );

  const invalidCancelRequest = createMockRequest({
    method: 'POST',
    url: '/api/matches/match-1/submissions//cancel'
  });
  invalidCancelRequest.params = { matchId: 'match-1', submissionId: '' };
  invalidCancelRequest.matchParticipant = { participantId: 'participant-1' };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        cancelController.cancel(invalidCancelRequest, createMockResponse(), (error) =>
          error ? reject(error) : resolve()
        );
      }),
    (error) => error instanceof ApiError && error.errorCode === 'invalid_submission_cancel_request'
  );

  const invalidDependencyRequest = createMockRequest({
    method: 'GET',
    url: '/api/matches/match-1/submissions//dependency-evaluation'
  });
  invalidDependencyRequest.params = { matchId: '', submissionId: '' };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        dependencyController.get(invalidDependencyRequest, createMockResponse(), (error) =>
          error ? reject(error) : resolve()
        );
      }),
    (error) => error instanceof ApiError && error.errorCode === 'invalid_dependency_evaluation_request'
  );

  const missingDependencyRequest = createMockRequest({
    method: 'GET',
    url: '/api/matches/match-1/submissions/submission-1/dependency-evaluation'
  });
  missingDependencyRequest.params = { matchId: 'match-1', submissionId: 'submission-1' };

  await assert.rejects(
    () =>
      new Promise((resolve, reject) => {
        dependencyController.get(missingDependencyRequest, createMockResponse(), (error) =>
          error ? reject(error) : resolve()
        );
      }),
    (error) => error instanceof ApiError && error.errorCode === 'submission_not_found'
  );
});
