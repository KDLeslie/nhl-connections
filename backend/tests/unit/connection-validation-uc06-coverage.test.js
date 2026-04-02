/* Purpose: Exercise UC-06 resolve-ambiguity branches to close service coverage gaps. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConnectionValidationPublisher } from '../../src/realtime/connectionValidationPublisher.js';
import { createConnectionValidationService } from '../../src/services/validation/connectionValidationService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createValidationEvidenceService } from '../../src/services/validation/validationEvidenceService.js';
import { createValidationLatencyMetricsService } from '../../src/services/validation/validationLatencyMetricsService.js';

function createClock(iso = '2026-03-15T18:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

function seedBlockedAmbiguousSubmission(runtime, { matchId, participantId, submissionId }) {
  runtime.createMatch({
    activeTurnParticipantId: participantId,
    currentPlayerId: '8478402',
    matchId,
    participants: [
      {
        accountId: 'account-1',
        participantId,
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId,
    participantId,
    submissionId,
    submittedPlayerText: 'John Smith',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId,
    outcome: 'blocked_ambiguous_identity',
    response: {
      body: {
        disambiguation: {
          candidates: [
            {
              candidateId: 'candidate-1'
            }
          ]
        },
        submissionId,
        validationStatus: 'ambiguous'
      },
      status: 200
    },
    submissionId
  });
}

function createService(runtime, overrides = {}) {
  const clock = createClock();

  return createConnectionValidationService({
    clock,
    connectionValidationPublisher: createConnectionValidationPublisher(),
    matchRuntimeService: runtime,
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    validationEvidenceService: createValidationEvidenceService({ clock }),
    validationLatencyMetricsService: createValidationLatencyMetricsService(),
    ...overrides
  });
}

test('submitConnection uses submittedCanonicalPlayerId when selected resolution succeeds', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-selected-canonical',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  let selectedResolutionCalls = 0;
  let fallbackResolutionCalls = 0;
  const service = createService(runtime, {
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        fallbackResolutionCalls += 1;
        return {
          canonicalPlayerId: 'fallback-player',
          resolutionStatus: 'resolved'
        };
      },
      resolveSelectedCanonicalPlayer() {
        selectedResolutionCalls += 1;
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-selected-canonical',
    participantId: 'participant-1',
    submissionId: 'submission-selected-canonical',
    submittedCanonicalPlayerId: '8477934',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
  assert.equal(response.body.canonicalPlayerId, '8477934');
  assert.equal(selectedResolutionCalls, 1);
  assert.equal(fallbackResolutionCalls, 0);
});

test('submitConnection publishes a default 30-second turn timer when runtime turnTimerSeconds is invalid', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-default-turn-timer',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const turnStateEvents = [];
  const service = createService(runtime, {
    matchRuntimeService: {
      ...runtime,
      getMatch(matchId) {
        const match = runtime.getMatch(matchId);
        return match
          ? {
              ...match,
              turnTimerSeconds: 0
            }
          : null;
      }
    },
    turnChannel: {
      publishTurnAdvance() {},
      publishTurnPause() {},
      publishTurnState({ payload }) {
        turnStateEvents.push(payload);
      },
      publishValidationResult() {}
    }
  });

  const response = service.submitConnection({
    matchId: 'match-default-turn-timer',
    participantId: 'participant-1',
    submissionId: 'submission-default-turn-timer',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(turnStateEvents.length >= 1, true);
  assert.equal(turnStateEvents[0].timerRemainingSeconds, 30);
  assert.equal(turnStateEvents[0].remainingMs, 30_000);
});

test('submitConnection falls back to the clock timestamp when the timer state omits serverTimestamp', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-missing-timer-timestamp',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const turnStateEvents = [];
  const service = createService(runtime, {
    timerService: {
      ensureTimer() {
        return {
          expiresAt: '2026-03-15T18:00:30.000Z',
          matchId: 'match-missing-timer-timestamp',
          remainingMs: 4_500,
          turnId: 'turn-1'
        };
      },
      isSubmissionBeforeExpiry() {
        return true;
      }
    },
    turnChannel: {
      publishTurnAdvance() {},
      publishTurnPause() {},
      publishTurnState({ payload }) {
        turnStateEvents.push(payload);
      },
      publishValidationResult() {}
    }
  });

  const response = service.submitConnection({
    matchId: 'match-missing-timer-timestamp',
    participantId: 'participant-1',
    submissionId: 'submission-missing-timer-timestamp',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(turnStateEvents.length >= 1, true);
  assert.equal(turnStateEvents[0].serverTimestamp, '2026-03-15T18:00:00.000Z');
  assert.equal(turnStateEvents[0].timerRemainingSeconds, 5);
});

test('resolveAmbiguousSubmission throws when submission does not exist', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  const service = createService(runtime);

  assert.throws(
    () =>
      service.resolveAmbiguousSubmission({
        candidateId: 'candidate-1',
        matchId: 'missing-match',
        participantId: 'participant-1',
        submissionId: 'missing-submission'
      }),
    /No submission exists/u
  );
});

test('resolveAmbiguousSubmission replays existing non-ambiguous outcomes unchanged', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-replay',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  runtime.registerSubmission({
    matchId: 'match-replay',
    participantId: 'participant-1',
    submissionId: 'submission-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  runtime.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-replay',
    outcome: 'rejected',
    response: {
      body: {
        submissionId: 'submission-replay',
        validationStatus: 'rejected'
      },
      status: 409
    },
    submissionId: 'submission-replay'
  });
  const service = createService(runtime);

  const response = service.resolveAmbiguousSubmission({
    candidateId: 'candidate-1',
    matchId: 'match-replay',
    participantId: 'participant-1',
    submissionId: 'submission-replay'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
});

test('resolveAmbiguousSubmission rejects when the selected candidate does not exist in disambiguation', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  seedBlockedAmbiguousSubmission(runtime, {
    matchId: 'match-missing-candidate',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous'
  });
  const service = createService(runtime, {
    turnInputService: {
      createAmbiguousDisambiguationPayload() {
        return {
          candidates: [],
          expiresAt: '2026-03-15T18:01:00.000Z'
        };
      },
      resolveCandidateFromDisambiguation() {
        return null;
      },
      validateSubmittedPlayerText(submittedPlayerText) {
        return {
          error: null,
          isValid: true,
          normalizedText: submittedPlayerText
        };
      }
    }
  });

  const response = service.resolveAmbiguousSubmission({
    candidateId: 'candidate-missing',
    matchId: 'match-missing-candidate',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
  assert.equal(response.body.errors[0].reasonCode, 'ambiguous_player_name');
});

test('resolveAmbiguousSubmission accepts a selected candidate and finalizes the submission', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  seedBlockedAmbiguousSubmission(runtime, {
    matchId: 'match-resolve-success',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous'
  });
  const service = createService(runtime, {
    chainService: {
      createEntry() {
        return {
          entryId: 'chain-entry-1'
        };
      }
    },
    turnInputService: {
      createAmbiguousDisambiguationPayload() {
        return {
          candidates: [],
          expiresAt: '2026-03-15T18:01:00.000Z'
        };
      },
      resolveCandidateFromDisambiguation() {
        return {
          candidateId: '8477934'
        };
      },
      validateSubmittedPlayerText(submittedPlayerText) {
        return {
          error: null,
          isValid: true,
          normalizedText: submittedPlayerText
        };
      }
    }
  });

  const response = service.resolveAmbiguousSubmission({
    candidateId: 'candidate-1',
    matchId: 'match-resolve-success',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
  assert.equal(response.body.canonicalPlayerId, '8477934');
  assert.equal(response.body.chainEntryId, 'chain-entry-1');
});

test('resolveAmbiguousSubmission returns a rate-limited response before candidate resolution', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  seedBlockedAmbiguousSubmission(runtime, {
    matchId: 'match-ambiguous-rate-limited',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-rate-limited'
  });
  const service = createService(runtime, {
    submissionRateLimitService: {
      evaluateSubmission() {
        return {
          allowed: false,
          cooldownUntil: '2026-03-15T18:00:03.000Z',
          state: {
            submissionCount: 5
          }
        };
      }
    },
    turnInputService: {
      createAmbiguousDisambiguationPayload() {
        return {
          candidates: [],
          expiresAt: '2026-03-15T18:01:00.000Z'
        };
      },
      resolveCandidateFromDisambiguation() {
        throw new Error('candidate resolution should not run when rate-limited');
      },
      validateSubmittedPlayerText(submittedPlayerText) {
        return {
          error: null,
          isValid: true,
          normalizedText: submittedPlayerText
        };
      }
    }
  });

  const response = service.resolveAmbiguousSubmission({
    candidateId: 'candidate-1',
    matchId: 'match-ambiguous-rate-limited',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous-rate-limited'
  });

  assert.equal(response.status, 429);
  assert.equal(response.body.validationStatus, 'rate_limited');
  assert.equal(response.body.retryAfterSeconds, 3);
  assert.equal(response.body.rateLimit.currentCount, 5);
});

test('submitConnection uses the default observability logger when a submission is rate-limited', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-default-rate-limit-logger',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const service = createService(runtime, {
    submissionRateLimitService: {
      evaluateSubmission() {
        return {
          allowed: false,
          cooldownUntil: '2026-03-15T18:00:04.000Z',
          state: {
            submissionCount: 6
          }
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-default-rate-limit-logger',
    participantId: 'participant-1',
    submissionId: 'submission-default-rate-limit-logger',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 429);
  assert.equal(response.body.validationStatus, 'rate_limited');
  assert.equal(response.body.retryAfterSeconds, 4);
  assert.equal(response.body.rateLimit.currentCount, 6);
});

test('submitConnection uses default rate-limit fallback values when cooldown and state are absent', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-default-rate-limit-fallbacks',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const service = createService(runtime, {
    submissionRateLimitService: {
      evaluateSubmission() {
        return {
          allowed: false,
          cooldownUntil: null,
          state: null
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-default-rate-limit-fallbacks',
    participantId: 'participant-1',
    submissionId: 'submission-default-rate-limit-fallbacks',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 429);
  assert.equal(response.body.retryAfterSeconds, 0);
  assert.equal(response.body.rateLimit.currentCount, 0);
});

test('submitConnection rejects unsupported-league-only evidence with the documented reason code', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-unsupported-league',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const teammateValidationCalls = [];
  const service = createService(runtime, {
    teammateValidationService: {
      findTeammateEvidence(input) {
        teammateValidationCalls.push(input);
        return {
          qualifyingCandidates: [],
          unsupportedLeagueCandidates: [
            {
              evidenceStatus: 'unsupported_league',
              supportingLeague: 'ahl'
            }
          ]
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-unsupported-league',
    participantId: 'participant-1',
    submissionId: 'submission-unsupported-league',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
  assert.equal(response.body.errors[0].reasonCode, 'unsupported_league');
  assert.equal(teammateValidationCalls.length, 1);
  assert.deepEqual(teammateValidationCalls[0], {
    currentPlayerId: '8478402',
    submittedCanonicalPlayerId: '8477934'
  });
});

test('submitConnection rejects with no-evidence when unsupported-league candidates are omitted', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-no-evidence-without-unsupported-list',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const service = createService(runtime, {
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: []
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-no-evidence-without-unsupported-list',
    participantId: 'participant-1',
    submissionId: 'submission-no-evidence-without-unsupported-list',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
  assert.equal(response.body.errors[0].reasonCode, 'no_qualifying_teammate_overlap');
});

test('submitConnection keeps accepted gameplay results even when spectator fan-out fails', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-spectator-fanout-failure',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const service = createService(runtime, {
    spectatorChainUpdatePublisher: {
      publishAcceptedUpdate() {
        throw new Error('spectator update unavailable');
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-spectator-fanout-failure',
    participantId: 'participant-1',
    submissionId: 'submission-accepted',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
});

test('submitConnection returns timeout conflict when timer has already expired using default timeout resolution fallback', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-default-resolver',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  const service = createService(runtime, {
    timerService: {
      ensureTimer() {
        return {
          expiresAt: '2026-03-15T17:59:59.000Z',
          matchId: 'match-timeout-default-resolver',
          remainingMs: 0,
          serverTimestamp: '2026-03-15T18:00:00.000Z',
          turnId: 'turn-1'
        };
      },
      isSubmissionBeforeExpiry() {
        return false;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-timeout-default-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-timeout-default-resolver',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.message, 'Submission received after timeout expiry.');
  assert.equal(response.body.timeoutResult, null);
  assert.equal(response.body.validationStatus, 'timeout');
  assert.equal(
    runtime.getSubmission('match-timeout-default-resolver', 'submission-timeout-default-resolver'),
    null
  );
});

test('submitConnection publishes timeout resolution when expiry handling returns a non-duplicate timeout result', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-publish-resolved',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const publishedTimeouts = [];
  const service = createService(runtime, {
    timeoutRealtimeService: {
      publishResolved(timeoutResult) {
        publishedTimeouts.push(timeoutResult);
      }
    },
    timeoutResolutionService: {
      resolveTimeout() {
        return {
          timeoutResult: {
            matchId: 'match-timeout-publish-resolved',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-15T18:00:00.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    },
    timerService: {
      ensureTimer() {
        return {
          expiresAt: '2026-03-15T17:59:59.000Z',
          matchId: 'match-timeout-publish-resolved',
          remainingMs: 0,
          serverTimestamp: '2026-03-15T18:00:00.000Z',
          turnId: 'turn-1'
        };
      },
      isSubmissionBeforeExpiry() {
        return false;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-timeout-publish-resolved',
    participantId: 'participant-1',
    submissionId: 'submission-timeout-publish-resolved',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'timeout');
  assert.equal(response.body.timeoutResult?.outcome, 'eliminated');
  assert.equal(publishedTimeouts.length, 1);
  assert.equal(publishedTimeouts[0].matchId, 'match-timeout-publish-resolved');
});

test('submitConnection tolerates timeout publish calls through the default timeout realtime fallback', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-default-publisher',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  const service = createService(runtime, {
    timeoutResolutionService: {
      resolveTimeout() {
        return {
          timeoutResult: {
            matchId: 'match-timeout-default-publisher',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-15T18:00:00.000Z',
            winnerParticipantId: null
          },
          wasDuplicate: false
        };
      }
    },
    timerService: {
      ensureTimer() {
        return {
          expiresAt: '2026-03-15T17:59:59.000Z',
          matchId: 'match-timeout-default-publisher',
          remainingMs: 0,
          serverTimestamp: '2026-03-15T18:00:00.000Z',
          turnId: 'turn-1'
        };
      },
      isSubmissionBeforeExpiry() {
        return false;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-timeout-default-publisher',
    participantId: 'participant-1',
    submissionId: 'submission-timeout-default-publisher',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'timeout');
  assert.equal(response.body.timeoutResult?.outcome, 'eliminated');
});

test('submitConnection falls back to resolvePlayerIdentity when selected canonical resolver is not implemented', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock()
  });
  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-fallback-selected-resolver',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  let fallbackCalls = 0;
  const service = createService(runtime, {
    playerIdentityResolutionService: {
      resolvePlayerIdentity() {
        fallbackCalls += 1;
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-fallback-selected-resolver',
    participantId: 'participant-1',
    submissionId: 'submission-fallback-selected-resolver',
    submittedCanonicalPlayerId: '8477934',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
  assert.equal(response.body.canonicalPlayerId, '8477934');
  assert.equal(fallbackCalls, 1);
});
