/* Purpose: Close remaining UC-45-related branch gaps without production behavior changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTION_ELIGIBILITY,
  createConnectionStatePolicy
} from '../../src/services/connection/connectionStatePolicy.js';
import { createReconnectService } from '../../src/services/connection/reconnectService.js';
import { createConflictPrecedencePolicy } from '../../src/services/conflictPrecedencePolicy.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createMatchProgressSnapshotService } from '../../src/services/matchProgressSnapshotService.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';
import { createSubmissionValidationService } from '../../src/services/submissionValidationService.js';
import { createTimeoutOutcomeResolver } from '../../src/services/match/timeoutOutcomeResolver.js';
import { createTimeoutResultDeliveryService } from '../../src/services/match/timeoutResultDeliveryService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { PUBLIC_LOBBY_STATUS } from '../../src/models/publicLobby.js';
import { LOBBY_STATUS } from '../../src/types/lobby.js';

function createClock(nowIso = '2026-03-27T18:00:00.000Z') {
  return {
    now() {
      return new Date(nowIso);
    }
  };
}

test('conflict precedence policy handles nullish timestamps and tie-breakers', () => {
  const policy = createConflictPrecedencePolicy();

  const leftWins = policy.selectWinner(
    { serverAcceptedAt: null, submissionId: null },
    { serverAcceptedAt: undefined, submissionId: 'submission-b' }
  );
  assert.equal(leftWins.winner.submissionId, null);
  assert.equal(leftWins.tieBreakApplied, false);

  const rightWins = policy.selectWinner(
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'submission-b' },
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'submission-a' }
  );
  assert.equal(rightWins.winner.submissionId, 'submission-a');
  assert.equal(rightWins.tieBreakApplied, true);
});

test('match progress snapshot service hashes undefined chains and guards null snapshots', () => {
  const service = createMatchProgressSnapshotService();
  const snapshot = service.capture(
    {
      chainPlayerIds: undefined,
      currentPlayerId: undefined,
      matchId: 'match-1',
      scoreStateHash: undefined,
      turnId: undefined
    },
    '2026-03-27T18:00:00.000Z'
  );

  assert.equal(snapshot.chainStateHash, '');
  assert.equal(snapshot.currentPlayerContext, null);
  assert.equal(service.isUnchanged(null, snapshot), false);
});

test('submission validation service normalizes non-string input and falls back to submitted canonical ids', () => {
  let resolvedArgs;
  let submitArgs;
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve(args) {
        resolvedArgs = args;
        return {
          canonicalPlayerId: 123,
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection(input) {
        submitArgs = input;
        return {
          status: 202,
          body: {
            submissionId: input.submissionId,
            validationStatus: 'accepted'
          }
        };
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: false };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      },
      getMatch() {
        return {
          matchId: 'match-1',
          currentPlayerId: undefined
        };
      }
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    usedPlayerReservationStore: {
      seedFromChain() {},
      beginReservation() {
        return { status: 'pending' };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1',
    submittedCanonicalPlayerId: 'canonical-fallback',
    submittedPlayerText: 123,
    turnId: 'turn-1'
  });

  assert.equal(resolvedArgs.currentPlayerId, '');
  assert.equal(submitArgs.submittedPlayerText, '');
  assert.equal(submitArgs.submittedCanonicalPlayerId, 'canonical-fallback');
  assert.equal(response.body.serverAcceptedAt, '2026-03-27T18:00:00.000Z');
});

test('submission validation service maps invalid input errors and populates default message fields', () => {
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'player-1',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('should-not-submit');
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: false };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      },
      registerSubmission() {},
      finalizeSubmission() {}
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: {},
          isValid: false,
          normalizedText: 'normalized'
        };
      }
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    usedPlayerReservationStore: {
      seedFromChain() {},
      beginReservation() {
        return { status: 'pending' };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-invalid',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'invalid',
    turnId: undefined
  });

  assert.equal(response.body.message, null);
  assert.equal(response.body.reasonCode, null);
});

test('submission validation service fills rejected-event defaults when timer metadata is missing', () => {
  const published = [];
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'player-1',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('should-not-submit');
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: false };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      },
      registerSubmission() {},
      finalizeSubmission() {}
    },
    playerSubmissionValidationService: {
      buildRejectedResponse({ errors, submissionId, validationStatus }) {
        return {
          status: 409,
          body: {
            errors,
            submissionId,
            validationStatus
          }
        };
      }
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    turnChannel: {
      publishValidationResult({ payload }) {
        published.push(payload);
      }
    },
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: {
            message: 'bad input'
          },
          isValid: false,
          normalizedText: 'bad'
        };
      }
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    usedPlayerReservationStore: {
      seedFromChain() {},
      beginReservation() {
        return { status: 'pending' };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-invalid-event',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'invalid',
    turnId: undefined
  });

  assert.equal(published[0].timerBehavior, 'running_unchanged');
});

test('submission validation service handles duplicate reservations without a blocking policy', () => {
  let seedArgs;
  let registerArgs;
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'player-1',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('should-not-submit');
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: false };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      },
      getMatch() {
        return null;
      },
      registerSubmission(input) {
        registerArgs = input;
      },
      finalizeSubmission() {}
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: null,
          isValid: true,
          normalizedText: '   '
        };
      }
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    usedPlayerReservationStore: {
      seedFromChain(args) {
        seedArgs = args;
      },
      beginReservation() {
        return {
          status: 'duplicate',
          conflict: null
        };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-duplicate',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'duplicate',
    turnId: undefined
  });

  assert.deepEqual(seedArgs.chainPlayerIds, []);
  assert.equal(registerArgs.turnId, 'turn-unknown');
  assert.equal(
    response.body.errors[0].message.startsWith('Duplicate submission: This player'),
    true
  );
  assert.equal(response.body.errors[0].priorChainEntryId, undefined);
  assert.equal(response.body.errors[0].priorOrderIndex, undefined);
  assert.equal(response.body.errors.length, 1);
});

test('submission validation service appends powerup blocked errors and prior chain context', () => {
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'player-1',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('should-not-submit');
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: false };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      },
      getMatch() {
        return {
          blockedPlayerPolicies: [
            {
              blockedCanonicalPlayerId: 'player-1'
            }
          ],
          chainPlayerIds: ['player-1'],
          currentPlayerId: 'player-1'
        };
      },
      registerSubmission() {},
      finalizeSubmission() {}
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: null,
          isValid: true,
          normalizedText: 'Known Player'
        };
      }
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    usedPlayerReservationStore: {
      seedFromChain() {},
      beginReservation() {
        return {
          status: 'duplicate',
          conflict: {
            tieBreakApplied: true,
            wonBySubmissionId: 'submission-1'
          }
        };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-duplicate-policy',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'duplicate',
    turnId: 'turn-1'
  });

  const duplicateError = response.body.errors.find(
    (error) => error.reasonCode === 'duplicate_player'
  );
  assert.equal(duplicateError.priorChainEntryId, 'chain-entry-0');
  assert.equal(duplicateError.priorOrderIndex, 0);
  assert.equal(duplicateError.tieBreakApplied, true);
  assert.equal(duplicateError.wonBySubmissionId, 'submission-1');
  assert.equal(response.body.errors.length, 2);
});

test('submission validation service publishes unavailable events with default metadata', () => {
  const published = [];
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'player-1',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('should-not-submit');
      }
    },
    dependencyPolicyService: {
      evaluate() {
        return { fallbackApplied: true };
      }
    },
    matchRuntimeService: {
      getSubmission() {
        return null;
      }
    },
    submissionFeedbackPublisher: {
      publish() {}
    },
    submissionLatencyMetricsService: {
      recordDuplicateLatency() {}
    },
    turnChannel: {
      publishValidationResult({ payload }) {
        published.push(payload);
      }
    },
    unavailableGuidanceService: {
      buildGuidance() {
        return {
          guidanceMessage: 'retry later',
          reasonCode: 'maintenance',
          retryMode: 'manual',
          stateExpectationCode: 'unchanged'
        };
      }
    },
    unavailableResponseFactory({ submissionId }) {
      return {
        status: 503,
        body: {
          submissionId
        }
      };
    },
    usedPlayerReservationStore: {
      seedFromChain() {},
      beginReservation() {
        return { status: 'pending' };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-unavailable',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'any',
    turnId: 'turn-1'
  });

  assert.equal(published[0].retryContext, null);
  assert.equal(published[0].timerBehavior, 'running_unchanged');
  assert.equal(published[0].validationStatus, 'validation_unavailable');
});

test('connection state policy keeps timeout loss eligibility when marking unresponsive', () => {
  const policy = createConnectionStatePolicy();

  policy.markTimeoutLoss({
    matchId: 'match-1',
    participantId: 'participant-1'
  });
  const updated = policy.markUnresponsive({
    matchId: 'match-1',
    participantId: 'participant-1'
  });

  assert.equal(updated.actionEligibility, ACTION_ELIGIBILITY.TIMEOUT_LOST);
});

test('reconnect service rejects reconnects when timer metadata is missing', () => {
  const service = createReconnectService({
    connectionStatePolicy: createConnectionStatePolicy(),
    connectionStatusGateway: {
      publishOpponentReconnected() {}
    },
    disconnectDiagnosticsRecorder: {
      recordReconnectAttempt() {},
      recordIdentityMismatchReject() {},
      recordReconnectSuccess() {}
    },
    realtimeMatchService: {
      getMatch() {
        return {
          matchId: 'match-1',
          participants: [
            {
              participantId: 'participant-1'
            }
          ],
          status: 'active'
        };
      }
    },
    reconnectIdentityGuard: {
      validate() {
        return {
          allowed: true
        };
      }
    },
    resyncSnapshotGateway: {
      publishSnapshot() {}
    }
  });

  const response = service.reconnect({
    actor: {
      role: 'guest_user',
      guestSessionId: 'guest-1'
    },
    matchId: 'match-1',
    participantId: 'participant-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.reconnectStatus, 'rejected_timer_expired');
});

test('timeout outcome resolver handles both-disconnected paths with missing turn owners', () => {
  const policy = createConnectionStatePolicy();
  policy.markDisconnected({
    matchId: 'match-1',
    participantId: 'participant-1'
  });
  policy.markDisconnected({
    matchId: 'match-1',
    participantId: 'participant-2'
  });

  const resolver = createTimeoutOutcomeResolver({
    clock: createClock(),
    connectionStatePolicy: policy
  });

  const outcome = resolver.resolve({
    match: {
      matchId: 'match-1',
      participants: [
        { participantId: 'participant-1' },
        { participantId: 'participant-2' }
      ],
      state: {},
      status: 'active'
    }
  });

  assert.equal(outcome.outcomeReason, 'both_disconnected_first_timer_expired');
  assert.equal(outcome.losingParticipantId, 'participant-1');
});

test('timeout result delivery service skips delivery when no participants exist', () => {
  const deliveries = [];
  const service = createTimeoutResultDeliveryService({
    clock: createClock(),
    timeoutOutcomeGateway: {
      publishTimeoutOutcome(input) {
        deliveries.push(input);
      }
    }
  });

  const records = service.deliverOutcome({
    match: {
      matchId: 'match-1'
    },
    outcome: {
      resolutionFinalizedAt: '2026-03-27T17:59:00.000Z'
    }
  });

  assert.equal(records.length, 0);
  assert.equal(deliveries.length, 0);
});

test('match runtime service covers creation defaults and submission transitions', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });

  assert.equal(runtime.getMatch('missing'), null);
  assert.equal(runtime.getSubmission('missing', 'submission-1'), null);

  assert.throws(
    () =>
      runtime.createMatch({
        currentPlayerId: 'player-1',
        matchId: '',
        participants: [
          {
            participantId: 'participant-1',
            role: 'registered_user'
          }
        ],
        turnId: 'turn-1'
      }),
    (error) => error?.message?.includes('matchId')
  );
  assert.throws(
    () =>
      runtime.createMatch({
        currentPlayerId: 'player-1',
        matchId: 'match-empty',
        participants: [],
        turnId: 'turn-1'
      }),
    (error) => error?.message?.includes('participants')
  );

  const matchActive = runtime.createMatch({
    currentPlayerId: 'player-1',
    matchId: 'match-1',
    participants: [
      {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        role: 'guest_user'
      }
    ],
    settingsSnapshot: 5,
    turnId: 'turn-1',
    turnTimerSeconds: 0,
    createdAt: '   '
  });
  assert.equal(matchActive.turnTimerSeconds, 30);
  assert.equal(matchActive.settingsSnapshot, null);

  const matchCompleted = runtime.createMatch({
    currentPlayerId: 'player-2',
    matchId: 'match-2',
    participants: [
      {
        accountId: 'account-2',
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    settingsSnapshot: {
      mode: 'test'
    },
    status: 'completed',
    turnId: 'turn-2'
  });
  assert.deepEqual(matchCompleted.settingsSnapshot, {
    mode: 'test'
  });

  assert.throws(
    () => runtime.setMatchStatus('missing', 'active'),
    (error) => error?.errorCode === 'match_not_found'
  );
  assert.throws(
    () =>
      runtime.authorizeParticipantActor({
        actor: {
          accountId: 'account-2',
          role: 'registered_user'
        },
        matchId: 'match-1',
        participantId: 'missing'
      }),
    (error) => error?.errorCode === 'match_submission_forbidden'
  );

  const authGuest = runtime.authorizeParticipantActor({
    actor: {
      guestSessionId: 'guest-1',
      role: 'guest_user'
    },
    matchId: 'match-1',
    participantId: 'participant-1'
  });
  assert.equal(authGuest.participant.participantId, 'participant-1');

  const latest = runtime.findLatestMatchForActor({
    guestSessionId: 'guest-1',
    role: 'guest_user'
  });
  assert.equal(latest.match.matchId, 'match-1');

  assert.throws(
    () =>
      runtime.finalizeSubmission({
        eventPayload: null,
        matchId: 'match-1',
        outcome: 'accepted',
        response: null,
        submissionId: 'submission-missing'
      }),
    (error) => error?.errorCode === 'submission_not_found'
  );

  runtime.registerSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-1',
    outcome: 'blocked_ambiguous_identity',
    response: null,
    submissionId: 'submission-1'
  });

  runtime.finalizeSubmission({
    eventPayload: {
      stateChanged: true
    },
    matchId: 'match-1',
    outcome: 'accepted',
    response: null,
    submissionId: 'submission-1'
  });

  const existing = runtime.registerSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });
  assert.equal(existing.submissionId, 'submission-1');

  assert.throws(
    () =>
      runtime.finalizeSubmission({
        eventPayload: null,
        matchId: 'match-1',
        outcome: 'rejected',
        response: null,
        submissionId: 'submission-1'
      }),
    (error) => error?.errorCode === 'submission_outcome_conflict'
  );
});

test('conflict precedence policy evaluates timestamp differences before submission ids', () => {
  const policy = createConflictPrecedencePolicy();

const outcome = policy.selectWinner(
  {
    serverAcceptedAt: '2026-03-27T18:00:01.000Z',
    submissionId: 'submission-late'
  },
  {
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-early'
  }
);

assert.equal(outcome.winner.submissionId, 'submission-early');
assert.equal(outcome.tieBreakApplied, false);
});

test('match progress snapshot compares snapshots across every field', () => {
  const service = createMatchProgressSnapshotService();
  const before = {
    chainStateHash: 'a::b',
    currentPlayerContext: 'player-A',
    turnId: 'turn-1',
    scoreStateHash: 'score-a'
  };
  const after = {
    ...before
  };

  assert.equal(service.isUnchanged(before, after), true);
  assert.equal(service.isUnchanged(before, { ...after, scoreStateHash: 'score-b' }), false);
});

test('join attempt runtime helper skips realtime setup when runtime already exists', () => {
  let realtimeCreateCalled = false;
  const lobby = {
    lobbyId: 'lobby-runtime',
    visibility: 'public',
    status: PUBLIC_LOBBY_STATUS.IN_PROGRESS,
    participants: [
      { participantId: 'participant-1' },
      { participantId: 'participant-2' }
    ],
    stateVersion: 1
  };
  const service = createJoinAttemptService({
    clock: createClock(),
    lobbyRepository: {
      getLobby() {
        return lobby;
      },
      updateLobby() {
        return lobby;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          matchId: lobby.lobbyId,
          participants: lobby.participants,
          status: 'active',
          turnTimerSeconds: 30
        };
      },
      createMatch() {
        throw new Error('realtime match should already exist');
      }
    },
    matchmakingService: {
      findCompatibleLobby() {
        return null;
      },
      findJoinableLobby() {
        return null;
      }
    },
    publicLobbyEventsPublisher: {
      publish() {}
    },
    realtimeMatchService: {
      getMatch() {
        return {
          matchId: lobby.lobbyId
        };
      },
      createMatch() {
        realtimeCreateCalled = true;
      }
    }
  });

  service.synchronizePublicLobbyLifecycle({ lobbyId: lobby.lobbyId });
  assert.equal(realtimeCreateCalled, false);
});

test('private lobby start reuses existing match runtime without recreating metadata', () => {
  let realtimeCreateCalled = false;
  let matchRuntimeCreateCalled = false;
  const lobby = {
    lobbyId: 'private-1',
    visibility: 'private',
    status: LOBBY_STATUS.ACTIVE,
    hostParticipantId: 'participant-host',
    hostAccountId: 'account-host',
    connectedAt: '2026-03-27T17:00:00.000Z',
    matchStartedAt: '2026-03-27T17:01:00.000Z',
    participants: [
      { participantId: 'participant-host', accountId: 'account-host' },
      { participantId: 'participant-guest' }
    ],
    readyStatus: {},
    stateVersion: 0,
    settings: {}
  };

  const service = createPrivateLobbyStartService({
    clock: createClock(),
    errorCatalog: {
      create(details) {
        throw new Error(details?.errorCode ?? 'unexpected');
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: {
      getLobby() {
        return lobby;
      },
      updateLobby(lobbyId, updater) {
        const updated = updater(lobby);
        Object.assign(lobby, updated);
        return lobby;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          matchId: lobby.lobbyId,
          status: 'active',
          participants: lobby.participants,
          activeTurnParticipantId: 'participant-host',
          turnTimerSeconds: 30
        };
      },
      createMatch() {
        matchRuntimeCreateCalled = true;
        return null;
      }
    },
    prematchPowerupLoadoutService: {
      setSetupWindowState() {},
      recordMatchStartLoadoutAssignment() {}
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    },
    realtimeMatchService: {
      getMatch() {
        return {
          matchId: lobby.lobbyId
        };
      },
      createMatch() {
        realtimeCreateCalled = true;
      }
    }
  });

  const result = service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(result, lobby);
  assert.equal(matchRuntimeCreateCalled, false);
  assert.equal(realtimeCreateCalled, false);
});

test('conflict precedence policy applies tie-break when timestamps parse equal', () => {
  const policy = createConflictPrecedencePolicy();

  const outcome = policy.selectWinner(
    {
      serverAcceptedAt: '2026-03-27T18:00:00.000Z',
      submissionId: 'submission-left'
    },
    {
      serverAcceptedAt: '2026-03-27T18:00:00.000Z',
      submissionId: 'submission-right'
    }
  );

  assert.equal(outcome.winner.submissionId, 'submission-left');
  assert.equal(outcome.tieBreakApplied, true);
  assert.equal(outcome.comparison, -1);
});

test('match progress snapshot hashes provided chain player ids', () => {
  const service = createMatchProgressSnapshotService();
  const snapshot = service.capture(
    {
      chainPlayerIds: ['a', 'b'],
      currentPlayerId: 'player-a',
      matchId: 'match-chain',
      turnId: 'turn-1'
    },
    '2026-03-27T18:00:00.000Z'
  );

  assert.equal(snapshot.chainStateHash, 'a::b');
});

test('join attempt runtime helper creates runtime when realtime match is missing', () => {
  let matchCreated = false;
  let realtimeCreated = false;
  const lobby = {
    lobbyId: 'lobby-runtime-new',
    visibility: 'public',
    status: PUBLIC_LOBBY_STATUS.IN_PROGRESS,
    participants: [
      { participantId: 'participant-1' },
      { participantId: 'participant-2' }
    ],
    stateVersion: 1
  };

  const service = createJoinAttemptService({
    clock: createClock(),
    lobbyRepository: {
      getLobby() {
        return lobby;
      },
      updateLobby() {
        return lobby;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return null;
      },
      createMatch() {
        matchCreated = true;
        return {
          matchId: lobby.lobbyId,
          participants: lobby.participants,
          status: 'active',
          turnTimerSeconds: undefined
        };
      }
    },
    matchmakingService: {
      findCompatibleLobby() {
        return null;
      },
      findJoinableLobby() {
        return null;
      }
    },
    publicLobbyEventsPublisher: {
      publish() {}
    },
    realtimeMatchService: {
      getMatch() {
        throw new Error('realtime missing');
      },
      createMatch() {
        realtimeCreated = true;
      }
    }
  });

  service.synchronizePublicLobbyLifecycle({ lobbyId: lobby.lobbyId });
  assert.equal(matchCreated, true);
  assert.equal(realtimeCreated, true);
});

test('private lobby start creates new runtime and realtime match when none exist', () => {
  let matchRuntimeCreated = false;
  let realtimeCreated = false;
  const lobby = {
    lobbyId: 'private-new',
    visibility: 'private',
    status: LOBBY_STATUS.ACTIVE,
    hostParticipantId: 'participant-host',
    hostAccountId: 'account-host',
    connectedAt: '2026-03-27T17:00:00.000Z',
    participants: [
      { participantId: 'participant-host', accountId: 'account-host' },
      { participantId: 'participant-guest' }
    ],
    readyStatus: {},
    stateVersion: 0,
    settings: {},
    matchStartedAt: null
  };

  const service = createPrivateLobbyStartService({
    clock: createClock(),
    errorCatalog: {
      create(details) {
        throw new Error(details?.errorCode ?? 'unexpected');
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: {
      getLobby() {
        return lobby;
      },
      updateLobby(lobbyId, updater) {
        const updated = updater(lobby);
        Object.assign(lobby, updated);
        return lobby;
      }
    },
    matchRuntimeService: {
      getMatch() {
        return null;
      },
      createMatch() {
        matchRuntimeCreated = true;
        return {
          matchId: lobby.lobbyId,
          status: 'active',
          participants: lobby.participants,
          turnTimerSeconds: 15
        };
      }
    },
    prematchPowerupLoadoutService: {
      ensureSetupSession() {},
      setSetupWindowState() {},
      recordMatchStartLoadoutAssignment() {}
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    },
    realtimeMatchService: {
      getMatch() {
        throw new Error('realtime missing');
      },
      createMatch() {
        realtimeCreated = true;
      }
    }
  });

  service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(matchRuntimeCreated, true);
  assert.equal(realtimeCreated, true);
});
