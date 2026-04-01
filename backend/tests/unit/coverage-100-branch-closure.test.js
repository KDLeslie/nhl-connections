/* Purpose: Close remaining branch/line gaps from test-coverage.txt without production code changes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSpectatorInputGuard } from '../../src/services/match/spectatorInputGuard.js';
import { createOperationalSignalsService } from '../../src/services/operationalSignalsService.js';
import { createPlayerSubmissionValidationService } from '../../src/services/playerSubmissionValidationService.js';
import { createConnectionValidationService } from '../../src/services/validation/connectionValidationService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createPlayerIdentityResolutionService } from '../../src/services/validation/playerIdentityResolutionService.js';
import { createValidationLatencyMetricsService } from '../../src/services/validation/validationLatencyMetricsService.js';
import { createPowerupBlockedValidationError } from '../../src/validation/uc44/powerup-blocked-message.js';
import { selectGuidance } from '../../src/validation/uc44/guidance-policy.js';
import { createMessageGroupLifecycle } from '../../src/validation/uc44/message-group-lifecycle.js';
import { normalizePlayerSubmissionText } from '../../src/validation/uc44/normalization.js';
import { evaluateRetryBoundary } from '../../src/validation/uc44/retry-boundary.js';

function createConnectionValidationHarness(overrides = {}) {
  const nowIso = overrides.nowIso ?? '2026-03-27T18:00:00.000Z';
  const finalizations = [];
  const match =
    overrides.match ??
    {
      blockedPlayerPolicies: [],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    };

  const service = createConnectionValidationService({
    clock:
      overrides.clock ??
      {
        now() {
          return new Date(nowIso);
        }
      },
    connectionValidationPublisher:
      overrides.connectionValidationPublisher ??
      {
        publishValidationResult() {}
      },
    matchRuntimeService:
      overrides.matchRuntimeService ??
      {
        assertSubmissionContext() {
          return structuredClone(match);
        },
        finalizeSubmission(input) {
          finalizations.push(input);
          return {
            response: input.response
          };
        },
        getSubmission() {
          return null;
        },
        registerSubmission() {}
      },
    nhlEvidenceLookupService:
      overrides.nhlEvidenceLookupService ??
      {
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
    playerIdentityResolutionService:
      overrides.playerIdentityResolutionService ??
      {
        getCanonicalPlayerDisplayName() {
          return 'Current Player';
        },
        resolvePlayerIdentity() {
          return {
            canonicalPlayerId: 'player-next',
            resolutionStatus: 'resolved'
          };
        }
      },
    playerSubmissionValidationService: overrides.playerSubmissionValidationService,
    submissionRateLimitService: overrides.submissionRateLimitService,
    teammateValidationService: overrides.teammateValidationService,
    timeoutResolutionService: overrides.timeoutResolutionService,
    timerService: overrides.timerService,
    turnAvailabilityService: overrides.turnAvailabilityService,
    turnInputService: overrides.turnInputService,
    turnDuplicateService: overrides.turnDuplicateService,
    validationEvidenceService:
      overrides.validationEvidenceService ??
      {
        findBySubmissionId() {
          return {
            acceptedPlayerId: 'player-next',
            evidenceSource: 'nhl_api',
            gameType: 'regular_season',
            recordedAt: '2026-03-27T18:00:00.000Z',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          };
        },
        recordAcceptedEvidence() {
          return {
            evidenceSource: 'nhl_api',
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          };
        }
      },
    validationLatencyMetricsService:
      overrides.validationLatencyMetricsService ??
      {
        recordOutcome() {
          return null;
        }
      }
  });

  return {
    finalizations,
    service
  };
}

test('uc44 helper utilities cover fallback branches for guidance, normalization, retry, and lifecycle defaults', () => {
  const normalizedNonString = normalizePlayerSubmissionText(null);
  assert.equal(normalizedNonString.originalText, '');
  assert.equal(normalizedNonString.lookupText, '');

  const ruleViolation = selectGuidance({
    reasonCategory: 'rule_violation'
  });
  assert.equal(ruleViolation.nextStepClass, 'correct_input');

  const unknownCategory = selectGuidance({
    reasonCategory: 'some_new_reason'
  });
  assert.equal(unknownCategory.nextStepClass, 'choose_different_player');
  const notFoundWithoutNormalizationHint = selectGuidance({
    normalization: {
      normalizationApplied: false
    },
    reasonCategory: 'player_not_found'
  });
  assert.equal(
    /spacing and case were already normalized/iu.test(notFoundWithoutNormalizationHint.nextStep),
    false
  );

  const bounded = evaluateRetryBoundary({
    elapsedMs: Number.POSITIVE_INFINITY
  });
  assert.equal(bounded.autoRetryActive, true);
  assert.equal(bounded.retryWindowRemainingMs, 30_000);

  const lifecycle = createMessageGroupLifecycle();
  lifecycle.registerGroup({
    matchId: 'match-lifecycle',
    participantId: 'participant-1',
    serverTimestamp: '2999-01-01T00:00:00.000Z',
    submissionId: 'submission-lifecycle',
    validationStatus: 'rejected'
  });
  assert.equal(
    lifecycle.getActiveGroup({
      matchId: 'match-lifecycle',
      participantId: 'participant-1'
    })?.submissionId,
    'submission-lifecycle'
  );

  const blockedError = createPowerupBlockedValidationError({
    blockedPlayerName: 'Blocked Player',
    blockingOpponentDisplayName: 'Opponent Name'
  });
  assert.equal(blockedError.canonicalPlayerId, null);
  const unsupportedCriterionBlockedError = createPowerupBlockedValidationError({
    blockedCriterionType: 'unsupported',
    blockedCriterionValue: 'ignored',
    blockedPlayerName: 'Blocked Player',
    blockingOpponentDisplayName: 'Opponent Name'
  });
  assert.match(unsupportedCriterionBlockedError.message, /Choose a different player\./u);
  assert.equal(/targets/iu.test(unsupportedCriterionBlockedError.message), false);
});

test('operational signal service ignores rejection errors that do not provide a reason category', () => {
  const service = createOperationalSignalsService();
  assert.deepEqual(
    service.listSubmissionSignals({
      matchId: 'match-signals',
      submissionId: 'missing-submission'
    }),
    []
  );
  service.recordRejectedReasonCategories({
    errors: undefined,
    matchId: 'match-signals',
    participantId: 'participant-1',
    recordedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-signals'
  });

  service.recordRejectedReasonCategories({
    errors: [null, undefined, {}, { reasonCategory: 99 }, { reasonCategory: 'player_not_found' }],
    matchId: 'match-signals',
    participantId: 'participant-1',
    recordedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-signals'
  });

  const recorded = service.listSubmissionSignals({
    matchId: 'match-signals',
    submissionId: 'submission-signals'
  });
  assert.equal(recorded.length, 1);
  assert.equal(recorded[0].signalValue, 'player_not_found');
});

test('submission validation service uses clock defaults when server timestamps are omitted and handles empty errors', () => {
  const nowIso = '2026-03-27T18:00:00.000Z';
  const lifecycleRegistrations = [];
  const service = createPlayerSubmissionValidationService({
    clock: {
      now() {
        return new Date(nowIso);
      }
    },
    matchRuntimeService: {
      finalizeSubmission() {
        return null;
      },
      getSubmission() {
        return null;
      }
    },
    messageGroupLifecycle: {
      clear() {},
      getActiveGroup() {
        return null;
      },
      registerGroup(input) {
        lifecycleRegistrations.push(input);
        return {
          dismissalTimerRestarted: true,
          messageAutoDismissSeconds: 3,
          messageGroupId: 'message-group-1',
          replacedPriorMessageGroup: false,
          replacedPriorMessageGroupId: null
        };
      }
    },
    operationalSignalsService: {
      listSubmissionSignals() {
        return [];
      },
      recordRejectedReasonCategories() {},
      recordRetryTerminalOutcome() {},
      recordTimerIntegrityUnchanged() {}
    },
    turnAvailabilityService: {
      shouldBlock() {
        return true;
      }
    }
  });

  const rejected = service.buildRejectedResponse({
    errors: [],
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-empty-errors'
  });
  const unavailable = service.buildUnavailableResponse({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-default-time'
  });

  assert.equal(rejected.body.message, null);
  assert.equal(rejected.body.reasonCode, null);
  assert.equal(unavailable.status, 503);
  assert.equal(lifecycleRegistrations[0].serverTimestamp, nowIso);
  assert.equal(lifecycleRegistrations[1].serverTimestamp, nowIso);
});

test('spectator input guard resolves spectator identity from guest session id when account id is absent', () => {
  const seenUserIds = [];
  const guard = createSpectatorInputGuard({
    spectateInviteRepository: {
      findActiveSpectatorSession({ spectatorUserId }) {
        seenUserIds.push(spectatorUserId);
        return null;
      }
    }
  });

  assert.equal(
    guard.assertNotSpectator({
      actor: {
        guestSessionId: 'guest-session-1'
      },
      matchId: 'match-1'
    }),
    null
  );
  assert.deepEqual(seenUserIds, ['guest-session-1']);
});

test('validation latency metrics summarize includes rejected_no_evidence outcomes in threshold calculations', () => {
  const metrics = createValidationLatencyMetricsService();

  metrics.recordOutcome({
    outcome: 'accepted',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-accepted',
    validatedAt: '2026-03-27T18:00:01.000Z'
  });
  metrics.recordOutcome({
    outcome: 'rejected_no_evidence',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-rejected-no-evidence',
    validatedAt: '2026-03-27T18:00:01.500Z'
  });

  const summary = metrics.summarize({
    thresholdMilliseconds: 2_000
  });
  assert.equal(summary.attemptCount, 2);
  assert.equal(summary.withinThresholdCount, 2);
  assert.equal(summary.withinThresholdRate, 1);
});

test('match runtime service applies blocked player policy updates including null-safe resets', () => {
  const runtime = createMatchRuntimeService({
    clock: {
      now() {
        return new Date('2026-03-27T18:00:00.000Z');
      }
    }
  });

  runtime.createMatch({
    currentPlayerId: 'player-1',
    matchId: 'match-runtime-blocked-policy',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });

  assert.deepEqual(
    runtime.setBlockedPlayerPolicies('match-runtime-blocked-policy', null).blockedPlayerPolicies,
    []
  );
  assert.deepEqual(
    runtime.setBlockedPlayerPolicies('match-runtime-blocked-policy', [
      {
        blockedCanonicalPlayerId: 'player-2'
      }
    ]).blockedPlayerPolicies,
    [
      {
        blockedCanonicalPlayerId: 'player-2'
      }
    ]
  );
});

test('player identity resolution returns null display name for blank canonical ids without reading repository data', () => {
  const service = createPlayerIdentityResolutionService({
    playerRelationshipRepository: {
      findRelationshipEvidence() {
        return [];
      },
      listCanonicalPlayers() {
        throw new Error('should_not_read_canonical_players_for_blank_ids');
      }
    }
  });

  assert.equal(service.getCanonicalPlayerDisplayName('   '), null);
});

test('submission validation service covers not-found, forbidden, and non-cancelable error branches', () => {
  const service = createPlayerSubmissionValidationService({
    clock: {
      now() {
        return new Date('2026-03-27T18:00:00.000Z');
      }
    },
    matchRuntimeService: {
      finalizeSubmission() {
        return null;
      },
      getSubmission(_matchId, submissionId) {
        if (submissionId === 'foreign-submission') {
          return {
            outcome: null,
            participantId: 'participant-2'
          };
        }
        if (submissionId === 'not-cancelable-submission') {
          return {
            outcome: 'accepted',
            participantId: 'participant-1'
          };
        }
        return null;
      }
    },
    turnAvailabilityService: {
      shouldBlock() {
        return true;
      }
    }
  });

  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'missing-submission'
      }),
    (error) => error?.errorCode === 'submission_not_found' && error?.status === 404
  );
  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'foreign-submission'
      }),
    (error) => error?.errorCode === 'match_submission_forbidden' && error?.status === 403
  );
  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'not-cancelable-submission'
      }),
    (error) => error?.errorCode === 'submission_not_cancelable' && error?.status === 409
  );

  assert.throws(
    () =>
      service.getRetryStatus({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'missing-window'
      }),
    (error) => error?.errorCode === 'submission_not_found' && error?.status === 404
  );

  service.buildUnavailableResponse({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: '2026-03-27T18:00:00.000Z',
    submissionId: 'retry-window-owned-by-p1'
  });
  assert.throws(
    () =>
      service.getRetryStatus({
        matchId: 'match-1',
        participantId: 'participant-2',
        submissionId: 'retry-window-owned-by-p1'
      }),
    (error) => error?.errorCode === 'match_submission_forbidden' && error?.status === 403
  );
});

test('submission validation service reuses retry windows and marks recovered terminal state', () => {
  let nowIso = '2026-03-27T18:00:00.000Z';

  const service = createPlayerSubmissionValidationService({
    clock: {
      now() {
        return new Date(nowIso);
      }
    },
    matchRuntimeService: {
      finalizeSubmission() {
        return null;
      },
      getSubmission() {
        return null;
      }
    },
    turnAvailabilityService: {
      shouldBlock() {
        return false;
      }
    }
  });

  const firstUnavailable = service.buildUnavailableResponse({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-retry-window'
  });
  const secondUnavailable = service.buildUnavailableResponse({
    matchId: 'match-1',
    participantId: 'participant-1',
    serverTimestamp: '2026-03-27T18:00:10.000Z',
    submissionId: 'submission-retry-window'
  });

  assert.equal(
    firstUnavailable.body.retryContext.autoRetryStartedAt,
    secondUnavailable.body.retryContext.autoRetryStartedAt
  );

  nowIso = '2026-03-27T18:00:10.000Z';
  const retryStatus = service.getRetryStatus({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-retry-window'
  });

  assert.equal(retryStatus.body.validationStatus, 'recovered');
  assert.equal(retryStatus.body.retryWindowRemainingMs, null);
  assert.equal(retryStatus.body.retryWindowRemainingSeconds, null);

  const signals = service.getSubmissionSignals({
    matchId: 'match-1',
    submissionId: 'submission-retry-window'
  });
  assert.equal(
    signals.body.signals.some(
      (signal) =>
        signal.signalType === 'retry_terminal_outcome' && signal.signalValue === 'recovered'
    ),
    true
  );
});

test('connection validation service rethrows unexpected teammate lookup errors', () => {
  const lookupFailure = new Error('lookup exploded');
  const { service } = createConnectionValidationHarness({
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        throw lookupFailure;
      }
    }
  });

  assert.throws(
    () =>
      service.submitConnection({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-rethrow',
        submittedCanonicalPlayerId: 'player-next',
        submittedPlayerText: 'Player Next',
        turnId: 'turn-1'
      }),
    /lookup exploded/u
  );
});

test('connection validation service evidence reference guards reject non-accepted and missing-evidence submissions', () => {
  const rejectedSubmissionService = createConnectionValidationHarness({
    matchRuntimeService: {
      resolveEvidenceViewer() {
        return {
          submission: {
            outcome: 'rejected'
          }
        };
      }
    }
  }).service;

  assert.throws(
    () =>
      rejectedSubmissionService.getEvidenceReference({
        actor: {
          accountId: 'account-1',
          role: 'registered_user'
        },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-rejected'
      }),
    (error) =>
      error?.errorCode === 'validation_evidence_not_found' && /only available for accepted/i.test(error.message)
  );

  const missingEvidenceService = createConnectionValidationHarness({
    matchRuntimeService: {
      resolveEvidenceViewer() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    validationEvidenceService: {
      findBySubmissionId() {
        return null;
      },
      recordAcceptedEvidence() {
        return null;
      }
    }
  }).service;

  assert.throws(
    () =>
      missingEvidenceService.getEvidenceReference({
        actor: {
          accountId: 'account-1',
          role: 'registered_user'
        },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-accepted-no-evidence'
      }),
    (error) =>
      error?.errorCode === 'validation_evidence_not_found' && /No evidence reference exists/i.test(error.message)
  );
});

test('connection validation default uc44 fallback sets message and reason code to null when no primary error is present', () => {
  const { service } = createConnectionValidationHarness({
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: null,
          isValid: false,
          normalizedText: ''
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-null-error',
    submittedPlayerText: '',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.message, null);
  assert.equal(response.body.reasonCode, null);
});

test('connection validation applies timerBehavior fallback when custom uc44 responses omit timerBehavior', () => {
  const customUc44 = {
    buildRejectedResponse({ errors, submissionId, validationStatus }) {
      return {
        body: {
          errors,
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: validationStatus ?? 'rejected'
        },
        status: 409
      };
    },
    buildUnavailableResponse({ submissionId }) {
      return {
        body: {
          retryContext: {
            retryMode: 'auto_retry_then_manual'
          },
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: 'validation_unavailable'
        },
        status: 503
      };
    },
    clearParticipantContext() {}
  };

  const rejectedHarness = createConnectionValidationHarness({
    playerSubmissionValidationService: customUc44,
    turnAvailabilityService: {
      buildRetryContext() {
        return {};
      },
      clearUnavailable() {},
      markUnavailable() {},
      shouldBlock() {
        return false;
      }
    },
    turnInputService: {
      validateSubmittedPlayerText() {
        return {
          error: {
            message: 'Invalid input',
            reasonCode: 'invalid_submitted_player_text'
          },
          isValid: false,
          normalizedText: 'invalid input'
        };
      }
    }
  });

  rejectedHarness.service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-custom-rejected',
    submittedPlayerText: 'invalid input',
    turnId: 'turn-1'
  });
  assert.equal(rejectedHarness.finalizations[0].eventPayload.timerBehavior, 'running_unchanged');

  const unavailableHarness = createConnectionValidationHarness({
    playerSubmissionValidationService: customUc44,
    turnAvailabilityService: {
      buildRetryContext() {
        return {};
      },
      clearUnavailable() {},
      markUnavailable() {},
      shouldBlock() {
        return true;
      }
    }
  });

  unavailableHarness.service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-custom-unavailable',
    submittedPlayerText: 'valid text',
    turnId: 'turn-1'
  });
  assert.equal(unavailableHarness.finalizations[0].eventPayload.timerBehavior, 'running_unchanged');
});

test('connection validation uses default disambiguation resolver and blocked-policy fallback names', () => {
  const ambiguousHarness = createConnectionValidationHarness({
    matchRuntimeService: {
      assertSubmissionContext() {
        return {
          blockedPlayerPolicies: [],
          chainPlayerIds: ['player-current'],
          currentPlayerId: 'player-current',
          turnId: 'turn-1'
        };
      },
      finalizeSubmission(input) {
        return {
          response: input.response
        };
      },
      getSubmission() {
        return {
          outcome: 'blocked_ambiguous_identity',
          receivedAt: '2026-03-27T18:00:00.000Z',
          response: {
            body: {}
          },
          submittedPlayerText: 'Ambiguous Name',
          turnId: 'turn-1'
        };
      },
      registerSubmission() {}
    }
  });

  const ambiguousResult = ambiguousHarness.service.resolveAmbiguousSubmission({
    candidateId: 'missing-candidate',
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-ambiguous'
  });
  assert.equal(ambiguousResult.status, 409);

  const blockedPolicyHarness = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCanonicalPlayerId: 'blocked-player'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName() {
        return 'Current Player';
      },
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'blocked-player',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const blockedResult = blockedPolicyHarness.service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-blocked',
    submittedCanonicalPlayerId: 'blocked-player',
    submittedPlayerText: 'Submitted Blocked Player',
    turnId: 'turn-1'
  });

  assert.equal(blockedResult.status, 409);
  assert.equal(blockedResult.body.errors[0].blockedPlayerName, 'Submitted Blocked Player');
  assert.equal(blockedResult.body.errors[0].blockingOpponentDisplayName, 'the opponent');
});

test('connection validation resolves blocking policy when blocked-player policies are absent on the match object', () => {
  const { service } = createConnectionValidationHarness({
    match: {
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-no-block-policies',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
});

test('connection validation ignores unsupported or out-of-scope blocking policies', () => {
  const { service } = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCriterionType: 'unsupported_criterion',
          blockedCriterionValue: 'anything',
          participantId: 'participant-other',
          turnId: 'turn-other'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-unsupported-blocking-policy',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.validationStatus, 'accepted');
});

test('connection validation ignores matching unsupported and empty blocking criteria', () => {
  const { service: unsupportedCriterionService } = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCriterionType: 'unsupported_criterion',
          blockedCriterionValue: 'anything',
          participantId: 'participant-1',
          turnId: 'turn-1'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const unsupportedCriterionResponse = unsupportedCriterionService.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-unsupported-matching-policy',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(unsupportedCriterionResponse.status, 200);

  const { service: emptyCriterionService } = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCriterionType: 'team',
          blockedCriterionValue: '   ',
          participantId: 'participant-1',
          turnId: 'turn-1'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const emptyCriterionResponse = emptyCriterionService.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-empty-criterion-policy',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(emptyCriterionResponse.status, 200);
});

test('connection validation rejects exact team-id and matching year blocking policies', () => {
  const { service: teamBlockedService } = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCriterionType: 'team',
          blockedCriterionValue: '22',
          participantId: 'participant-1',
          turnId: 'turn-1'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const teamBlockedResponse = teamBlockedService.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-blocked-team-id',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(teamBlockedResponse.status, 409);
  assert.equal(teamBlockedResponse.body.validationStatus, 'rejected');

  const { service: yearBlockedService } = createConnectionValidationHarness({
    match: {
      blockedPlayerPolicies: [
        {
          blockedCriterionType: 'year',
          blockedCriterionValue: '2025',
          participantId: 'participant-1',
          turnId: 'turn-1'
        }
      ],
      chainPlayerIds: ['player-current'],
      currentPlayerId: 'player-current',
      turnId: 'turn-1'
    },
    playerIdentityResolutionService: {
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    }
  });

  const yearBlockedResponse = yearBlockedService.submitConnection({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-blocked-year',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(yearBlockedResponse.status, 409);
  assert.equal(yearBlockedResponse.body.validationStatus, 'rejected');
});
