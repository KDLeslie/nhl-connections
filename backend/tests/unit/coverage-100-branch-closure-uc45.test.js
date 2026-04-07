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
import { createTurnTimerAuthorityService } from '../../src/services/match/turnTimerAuthorityService.js';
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

test('conflict precedence policy orders by timestamp when available', () => {
  const policy = createConflictPrecedencePolicy();
  const result = policy.selectWinner(
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'early' },
    { serverAcceptedAt: '2026-03-27T18:00:02.000Z', submissionId: 'late' }
  );
  assert.equal(result.winner.submissionId, 'early');
  assert.equal(result.tieBreakApplied, false);
});

test('conflict precedence comparison handles both timestamps parsing correctly', () => {
  const policy = createConflictPrecedencePolicy();
  const comparison = policy.compare(
    { serverAcceptedAt: '2026-03-27T18:00:02.000Z', submissionId: 'later' },
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'earlier' }
  );
  assert.equal(comparison > 0, true);
});

test('conflict precedence winner fallback uses else branch and reports tieBreak false', () => {
  const policy = createConflictPrecedencePolicy();
  const winner = policy.selectWinner(
    {
      serverAcceptedAt: '2026-03-27T18:00:03.000Z',
      submissionId: 'submission-late'
    },
    {
      serverAcceptedAt: '2026-03-27T18:00:01.000Z',
      submissionId: 'submission-early'
    }
  );
  assert.equal(winner.winner.submissionId, 'submission-early');
  assert.equal(winner.tieBreakApplied, false);
});

test('conflict precedence selectWinner takes right branch when left comparison loses', () => {
  const policy = createConflictPrecedencePolicy();
  const result = policy.selectWinner(
    {
      serverAcceptedAt: '2026-03-27T18:00:05.000Z',
      submissionId: 'later-submission'
    },
    {
      serverAcceptedAt: '2026-03-27T18:00:00.000Z',
      submissionId: 'earlier-submission'
    }
  );

  assert.equal(result.winner.submissionId, 'earlier-submission');
  assert.equal(result.loser.submissionId, 'later-submission');
  assert.equal(result.tieBreakApplied, false);
  assert.equal(result.comparison > 0, true);
});

test('conflict precedence comparison uses fallback when timestamps fail to parse', () => {
  const policy = createConflictPrecedencePolicy();
  const comparison = policy.compare(
    { serverAcceptedAt: 'abc', submissionId: 'left' },
    { serverAcceptedAt: 'zzz', submissionId: 'right' }
  );
  assert.equal(comparison < 0, true);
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

test('match progress snapshot service recognizes identical captures and detects differences', () => {
  const service = createMatchProgressSnapshotService();
  const before = service.capture(
    {
      chainPlayerIds: ['p1'],
      currentPlayerId: 'p1',
      matchId: 'match-x',
      scoreStateHash: 'score-1',
      turnId: 'turn-1'
    },
    '2026-03-27T18:00:00.000Z'
  );
  const same = service.capture(
    {
      chainPlayerIds: ['p1'],
      currentPlayerId: 'p1',
      matchId: 'match-x',
      scoreStateHash: 'score-1',
      turnId: 'turn-1'
    },
    '2026-03-27T18:00:00.000Z'
  );
  const updated = {
    ...same,
    currentPlayerContext: 'p2',
    turnId: 'turn-2'
  };

  assert.equal(service.isUnchanged(before, same), true);
  assert.equal(service.isUnchanged(before, updated), false);
});

test('match progress snapshot service returns false when after snapshot is missing', () => {
  const service = createMatchProgressSnapshotService();
  const before = service.capture(
    {
      chainPlayerIds: ['p1'],
      currentPlayerId: 'p1',
      matchId: 'match-null',
      scoreStateHash: 'score-1',
      turnId: 'turn-1'
    },
    '2026-03-27T18:00:00.000Z'
  );

  assert.equal(service.isUnchanged(before, null), false);
});

test('match progress snapshot service returns false when both snapshots are missing', () => {
  const service = createMatchProgressSnapshotService();
  assert.equal(service.isUnchanged(null, null), false);
});

function createPublicLobbySyncService({ matchOverride = {} } = {}) {
  const nowIso = '2026-03-27T18:00:00.000Z';
  const baseLobby = {
    lobbyId: 'public-lobby-1',
    visibility: 'public',
    status: PUBLIC_LOBBY_STATUS.FILLING,
    settings: {
      maxPlayers: 2,
      powerupSlotsPerPlayer: 1
    },
    participants: [
      {
        participantId: 'participant-1',
        playerId: 'account:p1',
        ready: true
      },
      {
        participantId: 'participant-2',
        playerId: 'account:p2',
        ready: true
      }
    ],
    readyStatus: {},
    stateVersion: 1,
    autoStartCountdownDurationSeconds: 5,
    autoStartCountdownStartedAt: nowIso,
    autoStartCountdownExpiresAt: '2026-03-27T18:00:05.000Z'
  };

  let storedLobby = structuredClone(baseLobby);
  const lobbyRepository = {
    getLobby() {
      return structuredClone(storedLobby);
    },
    updateLobby(lobbyId, updater) {
      const current = structuredClone(storedLobby);
      const updated = updater(current);
      if (!updated) {
        return null;
      }
      storedLobby = {
        ...storedLobby,
        ...updated
      };
      return updated;
    }
  };

  const realtimeMatchCalls = [];
  const realtimeMatchService = {
    getMatch() {
      throw new Error('not found');
    },
    createMatch(payload) {
      realtimeMatchCalls.push(payload);
      return payload;
    }
  };

  const matchRuntimeService = {
    getMatch() {
      return null;
    },
    createMatch(details) {
      return {
        ...details,
        participants: matchOverride.participants ?? details.participants,
        activeTurnParticipantId: matchOverride.activeTurnParticipantId,
        turnTimerSeconds: matchOverride.turnTimerSeconds
      };
    }
  };

  const service = createJoinAttemptService({
    clock: { now: () => new Date(nowIso) },
    lobbyRepository,
    matchRuntimeService,
    matchmakingService: {
      findCompatibleLobby() {
        return null;
      },
      findJoinableLobby() {
        return null;
      },
      confirmLobbySelection() {
        return { kind: 'no_lobby' };
      }
    },
    publicLobbyEventsPublisher: {
      publish() {}
    },
    playerRelationshipRepository: {
      listRelationships: () => []
    },
    randomIntImplementation: () => 0,
    realtimeMatchService,
    publicLobbyConfig: {
      autoStart: {
        minimumPlayers: 2,
        countdownSeconds: 5
      },
      defaultPreferences: {
        settings: {
          powerupSlotsPerPlayer: 1
        }
      }
    }
  });

  service.synchronizePublicLobbyLifecycle({
    lobbyId: baseLobby.lobbyId
  });

  return {
    realtimeMatchCalls
  };
}

test('join attempt service uses realtime participant owner when active turn missing', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      turnTimerSeconds: 15,
      participants: [
        { participantId: 'realtime-1' },
        { participantId: 'realtime-2' }
      ],
      activeTurnParticipantId: undefined
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.timerRemainingMs, Math.max(0, Math.round(15 * 1000)));
  assert.equal(realtimeCall.turnOwnerParticipantId, 'realtime-1');
});

test('join attempt service falls back to lobby participant owner when realtime participant id missing', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      participants: [{}, {}],
      activeTurnParticipantId: undefined
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.timerRemainingMs, Math.max(0, Math.round(30 * 1000)));
  assert.equal(realtimeCall.turnOwnerParticipantId, 'participant-1');
});

test('join attempt service honors match active turn participant id when provided', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      participants: [{ participantId: 'realtime-1' }],
      activeTurnParticipantId: 'active-owner',
      turnTimerSeconds: 10
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.turnOwnerParticipantId, 'active-owner');
});

test('join attempt service clamps negative timer remaining to zero', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      participants: [{ participantId: 'realtime-1' }],
      turnTimerSeconds: -1,
      activeTurnParticipantId: undefined
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.timerRemainingMs, 0);
});

test('join attempt service defaults timer when override supplies null', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      participants: [{ participantId: 'realtime-owner' }],
      turnTimerSeconds: null,
      activeTurnParticipantId: undefined
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.timerRemainingMs, Math.max(0, Math.round(30 * 1000)));
  assert.equal(realtimeCall.turnOwnerParticipantId, 'realtime-owner');
});

test('join attempt service falls back to lobby participant id when realtime participant id is undefined', () => {
  const { realtimeMatchCalls } = createPublicLobbySyncService({
    matchOverride: {
      participants: [{}],
      activeTurnParticipantId: undefined
    }
  });

  const realtimeCall = realtimeMatchCalls[0];
  assert.equal(realtimeCall.turnOwnerParticipantId, 'participant-1');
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

test('submission validation service adds blocked-powerup error for participant-specific policies', () => {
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
        return 'Player One';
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
          matchId: 'match-blocked',
          blockedPlayerPolicies: [
            {
              blockedCanonicalPlayerId: 'player-1',
              participantId: 'participant-1',
              blockedPlayerName: 'Blocked Player',
              blockingOpponentDisplayName: 'the-blocker'
            }
          ]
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
          normalizedText: 'blocked'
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
          conflict: null
        };
      },
      confirmReservation() {},
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-blocked',
    participantId: 'participant-1',
    submissionId: 'submission-blocked',
    submittedCanonicalPlayerId: 'player-1',
    submittedPlayerText: 'blocked',
    turnId: 'turn-1'
  });

  assert.equal(
    response.body.errors.some((error) => error.reasonCode === 'player_blocked_by_opponent'),
    true
  );
  assert.equal(response.body.errors[0].reasonCode, 'duplicate_player');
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

test('submission validation service honors canonical resolver unavailable outcomes', () => {
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          resolutionStatus: 'unavailable'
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
        return {};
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
    submissionId: 'submission-resolver-unavailable',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  assert.equal(response.body.validationStatus, 'validation_unavailable');
});

test('submission validation service releases reservation when validation throws', () => {
  let released = false;
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'canonical-target',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('network-error');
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
        return { chainPlayerIds: [] };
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
      releaseReservation() {
        released = true;
      }
    }
  });

  assert.throws(
    () =>
      service.submitSubmission({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-throws',
        submittedCanonicalPlayerId: 'canonical-1',
        submittedPlayerText: 'text',
        turnId: 'turn-1'
      }),
    (error) => error?.message === 'network-error'
  );
  assert.equal(released, true);
});

test('submission validation service returns unavailable when reservation cannot be obtained', () => {
  const released = [];
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'canonical-failed',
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
        return { chainPlayerIds: [] };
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
        return { status: 'unavailable' };
      },
      confirmReservation() {},
      releaseReservation() {
        released.push(true);
      }
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-unavailable-reservation',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  assert.equal(response.body.validationStatus, 'validation_unavailable');
  assert.equal(released.length, 0);
});

test('submission validation service releases reservation when connection returns non-accepted status', () => {
  let released = false;
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'canonical-success',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        return {
          status: 400,
          body: {
            submissionId: 'submission-400',
            validationStatus: 'rejected'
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
        return { chainPlayerIds: [] };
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
      releaseReservation() {
        released = true;
      }
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-bad-status',
    submittedCanonicalPlayerId: 'canonical-1',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 400);
  assert.equal(released, true);
});

test('submission validation service reuses stored responses and sets serverAcceptedAt when missing', () => {
  const storedResponse = {
    status: 200,
    body: {
      submissionId: 'submission-existing',
      serverAcceptedAt: null,
      validationStatus: 'accepted'
    }
  };
  const storedSubmission = {
    response: storedResponse,
    outcome: 'accepted',
    receivedAt: '2026-03-27T18:05:00.000Z'
  };
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'canonical-existing',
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
        return structuredClone(storedSubmission);
      },
      getMatch() {
        return null;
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
    submissionId: 'submission-existing',
    submittedCanonicalPlayerId: 'canonical-existing',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  assert.equal(response.body.serverAcceptedAt, storedSubmission.receivedAt);
});

test('submission validation service populates serverAcceptedAt for new accepted results', () => {
  let confirmed = false;
  const service = createSubmissionValidationService({
    clock: createClock(),
    canonicalPlayerResolver: {
      resolve() {
        return {
          canonicalPlayerId: 'canonical-new',
          resolutionStatus: 'resolved'
        };
      },
      getDisplayName() {
        return null;
      }
    },
    connectionValidationService: {
      submitConnection() {
        return {
          status: 202,
          body: {
            submissionId: 'submission-accepted',
            validationStatus: 'accepted',
            serverAcceptedAt: null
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
        return { chainPlayerIds: [] };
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
      confirmReservation() {
        confirmed = true;
      },
      releaseReservation() {}
    }
  });

  const response = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-accepted',
    submittedCanonicalPlayerId: 'canonical-new',
    submittedPlayerText: 'text',
    turnId: 'turn-1'
  });

  assert.equal(response.body.serverAcceptedAt, '2026-03-27T18:00:00.000Z');
  assert.equal(confirmed, true);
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

test('private lobby start skips realtime sync when realtime service is unavailable', () => {
  let matchRuntimeCreated = false;
  const lobby = {
    lobbyId: 'private-no-realtime',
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
          turnTimerSeconds: 30
        };
      }
    },
    prematchPowerupLoadoutService: null,
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    },
    realtimeMatchService: null
  });

  const result = service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(result.hostAccountId, 'account-host');
  assert.equal(matchRuntimeCreated, true);
});

test('private lobby start clears timers when the existing match is completed', () => {
  let timerCleared = false;
  let timeoutCleared = false;
  const lobby = {
    lobbyId: 'private-completed',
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
    matchStartedAt: '2026-03-27T17:05:00.000Z'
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
          status: 'completed',
          participants: lobby.participants,
          turnTimerSeconds: 30
        };
      },
      createMatch() {
        return null;
      }
    },
    timerService: {
      clearTimersForMatch() {
        timerCleared = true;
        return 1;
      }
    },
    timeoutResolutionService: {
      clearForMatch() {
        timeoutCleared = true;
        return 1;
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    },
    realtimeMatchService: {
      getMatch() {
        return { matchId: lobby.lobbyId };
      },
      createMatch() {}
    }
  });

  const result = service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(result.hostAccountId, 'account-host');
  assert.equal(timerCleared, true);
  assert.equal(timeoutCleared, true);
});

test('private lobby start keeps runtime owner when active turn missing but participants have ids', () => {
  const realtimeCalls = [];
  const lobby = {
    lobbyId: 'private-match-owner',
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
    stateVersion: 5,
    settings: {},
    matchStartedAt: '2026-03-27T17:05:00.000Z'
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
          participants: [
            { participantId: 'match-1' },
            { participantId: 'match-2' }
          ],
          turnTimerSeconds: 20
        };
      },
      createMatch() {
        throw new Error('runtime should already exist');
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
        throw new Error('realtime missing');
      },
      createMatch(payload) {
        realtimeCalls.push(payload);
        return payload;
      }
    }
  });

  service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(realtimeCalls[0].turnOwnerParticipantId, 'match-1');
});

test('private lobby start falls back to host turn owner when match participants lack ids', () => {
  const realtimeCalls = [];
  const lobby = {
    lobbyId: 'private-host-fallback',
    visibility: 'private',
    status: LOBBY_STATUS.ACTIVE,
    hostParticipantId: 'participant-host',
    hostAccountId: 'account-host',
    connectedAt: '2026-03-27T17:00:00.000Z',
    participants: [
      { participantId: undefined, accountId: 'account-host' },
      { participantId: 'participant-guest' }
    ],
    readyStatus: {},
    stateVersion: 2,
    settings: {},
    matchStartedAt: '2026-03-27T17:05:00.000Z'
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
          participants: [{ participantId: undefined }],
          turnTimerSeconds: 25
        };
      },
      createMatch() {
        throw new Error('runtime should already exist');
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
        throw new Error('realtime missing');
      },
      createMatch(payload) {
        realtimeCalls.push(payload);
        return payload;
      }
    }
  });

  service.startMatch({
    lobbyId: lobby.lobbyId,
    sessionAccountId: 'account-host'
  });

  assert.equal(realtimeCalls[0].turnOwnerParticipantId, 'participant-host');
});

test('turn timer authority retains owner when participants list absent', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    state: {
      timerRemainingMs: 100,
      turnOwnerParticipantId: 'owner-1'
    }
  };

  const result = service.applyTimerTick({
    match,
    elapsedMs: 200
  });

  assert.equal(result.turnExpired, true);
  assert.equal(result.turnLostParticipantId, 'owner-1');
  assert.equal(result.turnOwnerParticipantId, 'owner-1');
});

test('turn timer authority cycles owner when timer expires and participants available', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    participants: [
      { participantId: 'owner-1' },
      { participantId: 'owner-2' }
    ],
    state: {
      timerRemainingMs: 50,
      turnOwnerParticipantId: 'owner-1'
    }
  };

  const result = service.applyTimerTick({
    match,
    elapsedMs: 60
  });

  assert.equal(result.turnExpired, true);
  assert.equal(result.turnLostParticipantId, 'owner-1');
  assert.equal(result.turnOwnerParticipantId, 'owner-2');
});

test('turn timer authority retains owner when participants list is empty', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    participants: [],
    state: {
      timerRemainingMs: 20,
      turnOwnerParticipantId: 'owner-empty'
    }
  };

  const result = service.applyTimerTick({
    match,
    elapsedMs: 30
  });

  assert.equal(result.turnOwnerParticipantId, 'owner-empty');
  assert.equal(result.turnLostParticipantId, 'owner-empty');
});

test('turn timer authority selects first participant when turn owner no longer exists', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    participants: [
      { participantId: 'owner-1' },
      { participantId: 'owner-2' }
    ],
    state: {
      timerRemainingMs: 45,
      turnOwnerParticipantId: 'missing-owner'
    }
  };

  const result = service.applyTimerTick({
    match,
    elapsedMs: 60
  });

  assert.equal(result.turnOwnerParticipantId, 'owner-1');
  assert.equal(result.turnLostParticipantId, 'missing-owner');
});

test('turn timer authority retains owner when next participant id is missing', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    participants: [
      { participantId: 'owner-1' },
      {}
    ],
    state: {
      timerRemainingMs: 25,
      turnOwnerParticipantId: 'owner-1'
    }
  };

  const result = service.applyTimerTick({
    match,
    elapsedMs: 30
  });

  assert.equal(result.turnOwnerParticipantId, 'owner-1');
  assert.equal(result.turnLostParticipantId, 'owner-1');
});
