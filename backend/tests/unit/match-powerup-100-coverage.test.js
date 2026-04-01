/* Purpose: Close remaining match-powerup coverage gaps with focused unit tests and app-level resolver checks. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createMatchPowerupController } from '../../src/api/matchPowerups/matchPowerupController.js';
import { createOpponentPowerupUsageController } from '../../src/api/matchPowerups/opponentPowerupUsageController.js';
import { createPowerupFeedbackController } from '../../src/api/matchPowerups/powerupFeedbackController.js';
import { createRequireMatchFeedbackAccess } from '../../src/api/matchPowerups/requireMatchFeedbackAccess.js';
import { createMatchPowerupRequireParticipant } from '../../src/api/matchPowerups/requireMatchParticipant.js';
import { createRequireOpponentUsageAccess } from '../../src/api/matchPowerups/requireOpponentUsageAccess.js';
import { createAuthoritativePowerupStateChange } from '../../src/models/matchPowerups/authoritativePowerupStateChange.js';
import { createFallbackRecoveryRecord } from '../../src/models/matchPowerups/fallbackRecoveryRecord.js';
import { createInMatchPowerupAvailability } from '../../src/models/matchPowerups/inMatchPowerupAvailability.js';
import { createMatchPowerupActivationRequest } from '../../src/models/matchPowerups/matchPowerupActivationRequest.js';
import { createOpponentUsagePresentationVariant } from '../../src/models/matchPowerups/opponentUsagePresentationVariant.js';
import { createOpponentUsageReviewRecord } from '../../src/models/matchPowerups/opponentUsageReviewRecord.js';
import { createParticipantRealtimeState } from '../../src/models/matchPowerups/participantRealtimeState.js';
import { createPowerupActivationOutcome } from '../../src/models/matchPowerups/powerupActivationOutcome.js';
import { createPowerupSyncRetention } from '../../src/models/matchPowerups/powerupSyncRetention.js';
import { createPowerupTargetEvaluation } from '../../src/models/matchPowerups/powerupTargetEvaluation.js';
import { createPowerupTimingWindow } from '../../src/models/matchPowerups/powerupTimingWindow.js';
import { createMatchPowerupFeedbackGateway } from '../../src/realtime/matchPowerupFeedbackGateway.js';
import { createMatchPowerupGateway } from '../../src/realtime/matchPowerupGateway.js';
import { createMatchTurnWebSocketServer } from '../../src/realtime/matchTurnWebSocketServer.js';
import { createOpponentPowerupUsageGateway } from '../../src/realtime/opponentPowerupUsageGateway.js';
import { createMatchPowerupActivationService } from '../../src/services/matchPowerups/matchPowerupActivationService.js';
import { createMatchPowerupAvailabilityService } from '../../src/services/matchPowerups/matchPowerupAvailabilityService.js';
import { createMatchPowerupResyncService } from '../../src/services/matchPowerups/matchPowerupResyncService.js';
import { createMatchPowerupValidationService } from '../../src/services/matchPowerups/matchPowerupValidationService.js';
import { createOpponentPowerupUsageService } from '../../src/services/matchPowerups/opponentPowerupUsageService.js';
import { createOpponentUsageAudienceService } from '../../src/services/matchPowerups/opponentUsageAudienceService.js';
import { createOpponentUsagePresentationService } from '../../src/services/matchPowerups/opponentUsagePresentationService.js';
import { createOpponentUsageReconnectService } from '../../src/services/matchPowerups/opponentUsageReconnectService.js';
import { createOpponentUsageReviewService } from '../../src/services/matchPowerups/opponentUsageReviewService.js';
import { createPowerupConflictPolicy } from '../../src/services/matchPowerups/powerupConflictPolicy.js';
import { createPowerupFeedbackAudienceService } from '../../src/services/matchPowerups/powerupFeedbackAudienceService.js';
import { createPowerupFallbackRecoveryService } from '../../src/services/matchPowerups/powerupFallbackRecoveryService.js';
import { createPowerupFeedbackService } from '../../src/services/matchPowerups/powerupFeedbackService.js';
import { createPowerupHistoryService } from '../../src/services/matchPowerups/powerupHistoryService.js';
import { createPowerupReconnectSyncService } from '../../src/services/matchPowerups/powerupReconnectSyncService.js';
import { createPowerupStateVersionService } from '../../src/services/matchPowerups/powerupStateVersionService.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

function createMockResponse() {
  return {
    payload: null,
    statusCode: null,
    json(payload) {
      this.payload = payload;
      return this;
    },
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    }
  };
}

function runMiddleware(middleware, request) {
  return new Promise((resolve) => {
    middleware(request, {}, (error) => resolve(error ?? null));
  });
}

function createFakeSocket() {
  const handlers = new Map();
  return {
    destroyed: false,
    handlers,
    writes: [],
    destroy() {
      this.destroyed = true;
    },
    on(eventName, handler) {
      handlers.set(eventName, handler);
      return this;
    },
    write(chunk) {
      this.writes.push(chunk);
      return true;
    }
  };
}

test('match powerup models and small services cover validation, defaults, and cloning branches', () => {
  assert.throws(
    () =>
      createAuthoritativePowerupStateChange({
        affectedParticipantIds: [],
        createdAt: '2026-03-29T18:00:00.000Z',
        effectSummary: 'summary',
        matchId: 'match-1',
        stateVersion: -1,
        triggeringActivationOutcomeId: 'outcome-1'
      }),
    /stateVersion/
  );
  const stateChange = createAuthoritativePowerupStateChange({
    affectedParticipantIds: ['participant-1'],
    createdAt: '2026-03-29T18:00:00.000Z',
    effectSummary: 'summary',
    matchId: 'match-1',
    stateVersion: 1,
    triggeringActivationOutcomeId: 'outcome-1'
  });
  stateChange.affectedParticipantIds.push('participant-2');
  assert.deepEqual(stateChange.affectedParticipantIds, ['participant-1', 'participant-2']);

  assert.throws(
    () =>
      createInMatchPowerupAvailability({
        availabilityState: 'usable',
        defaultTimingWindowApplies: false,
        lastEvaluatedAt: '2026-03-29T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        remainingUses: -1,
        requiresGraphValidation: false,
        requiresTarget: false,
        timingWindowType: 'default_active_turn'
      }),
    /remainingUses/
  );
  assert.throws(
    () =>
      createInMatchPowerupAvailability({
        availabilityState: 'unsupported',
        defaultTimingWindowApplies: false,
        lastEvaluatedAt: '2026-03-29T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: false,
        timingWindowType: 'default_active_turn'
      }),
    /availabilityState/
  );
  assert.throws(
    () =>
      createMatchPowerupActivationRequest({
        activationRequestId: '',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        submittedAtServer: '2026-03-29T18:00:00.000Z'
      }),
    /activationRequestId/
  );
  assert.throws(
    () =>
      createMatchPowerupActivationRequest({
        activationRequestId: 'activation-1',
        matchId: '',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        submittedAtServer: '2026-03-29T18:00:00.000Z'
      }),
    /matchId/
  );
  assert.throws(
    () =>
      createMatchPowerupActivationRequest({
        activationRequestId: 'activation-1',
        matchId: 'match-1',
        participantId: '',
        powerupId: 'speed_up',
        submittedAtServer: '2026-03-29T18:00:00.000Z'
      }),
    /participantId/
  );
  assert.throws(
    () =>
      createMatchPowerupActivationRequest({
        activationRequestId: 'activation-1',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: '',
        submittedAtServer: '2026-03-29T18:00:00.000Z'
      }),
    /powerupId/
  );
  assert.throws(
    () =>
      createMatchPowerupActivationRequest({
        activationRequestId: 'activation-1',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        submittedAtServer: 'not-a-date'
    }),
    /submittedAtServer/
  );
  const availability = createInMatchPowerupAvailability({
    availabilityState: 'usable',
    defaultTimingWindowApplies: false,
    lastEvaluatedAt: '2026-03-29T18:00:00.000Z',
    matchId: 'match-1',
    participantId: 'participant-1',
    powerupId: 'speed_up',
    remainingUses: 1,
    requiresGraphValidation: false,
    requiresTarget: false,
    timingWindowType: 'default_active_turn'
  });
  assert.equal(availability.defaultTimingWindowApplies, false);
  assert.equal(availability.requiresGraphValidation, false);
  assert.equal(availability.requiresTarget, false);
  const activationRequest = createMatchPowerupActivationRequest({
    activationRequestId: 'activation-1',
    matchId: 'match-1',
    participantId: 'participant-1',
    powerupId: 'speed_up',
    requestedTarget: {
      nested: {
        participantId: 'participant-2'
      }
    },
    submittedAtServer: '2026-03-29T18:00:00.000Z'
  });
  activationRequest.requestedTarget.nested.participantId = 'changed';
  assert.equal(activationRequest.requestSource, 'live_match_ui');
  assert.equal(activationRequest.requiresGraphValidation, false);

  assert.throws(
    () =>
      createParticipantRealtimeState({
        connectionState: 'offline',
        lastConnectionChangeAt: '2026-03-29T18:00:00.000Z',
        lastDeliveredStateVersion: 0,
        matchId: 'match-1',
        participantId: 'participant-1',
        resyncRequired: false
      }),
    /connectionState/
  );
  assert.throws(
    () =>
      createParticipantRealtimeState({
        connectionState: 'connected',
        lastConnectionChangeAt: '2026-03-29T18:00:00.000Z',
        lastDeliveredStateVersion: -1,
        matchId: 'match-1',
        participantId: 'participant-1',
        resyncRequired: false
    }),
    /lastDeliveredStateVersion/
  );
  assert.equal(
    createParticipantRealtimeState({
      connectionState: 'connected',
      lastConnectionChangeAt: '2026-03-29T18:00:00.000Z',
      lastDeliveredStateVersion: 0,
      matchId: 'match-1',
      participantId: 'participant-1',
      resyncRequired: false
    }).resyncRequired,
    false
  );

  assert.throws(
    () =>
      createPowerupActivationOutcome({
        activationOutcomeId: 'outcome-1',
        activationRequestId: 'activation-1',
        appliedStateVersion: -1,
        matchId: 'match-1',
        outcome: 'accepted',
        participantId: 'participant-1',
        playerMessage: 'message',
        resolvedAt: '2026-03-29T18:00:00.000Z'
      }),
    /appliedStateVersion/
  );
  assert.throws(
    () =>
      createPowerupActivationOutcome({
        activationOutcomeId: 'outcome-1',
        activationRequestId: 'activation-1',
        matchId: 'match-1',
        outcome: 'unsupported',
        participantId: 'participant-1',
        playerMessage: 'message',
        resolvedAt: '2026-03-29T18:00:00.000Z'
      }),
    /outcome/
  );
  assert.throws(
    () =>
      createPowerupActivationOutcome({
        activationOutcomeId: 'outcome-1',
        activationRequestId: 'activation-1',
        matchId: 'match-1',
        outcome: 'accepted',
        participantId: 'participant-1',
        playerMessage: 'message',
        resolvedAt: '2026-03-29T18:00:00.000Z'
      }),
    /appliedStateVersion/
  );
  assert.throws(
    () =>
      createPowerupActivationOutcome({
        activationOutcomeId: 'outcome-1',
        activationRequestId: 'activation-1',
        appliedStateVersion: 1,
        matchId: 'match-1',
        outcome: 'rejected_timing',
        participantId: 'participant-1',
        playerMessage: 'message',
        resolvedAt: '2026-03-29T18:00:00.000Z'
    }),
    /non-applied outcomes/
  );
  assert.equal(
    createPowerupActivationOutcome({
      activationOutcomeId: 'outcome-consumed',
      activationRequestId: 'activation-1',
      appliedStateVersion: 2,
      matchId: 'match-1',
      outcome: 'consumed',
      participantId: 'participant-1',
      playerMessage: 'message',
      resolvedAt: '2026-03-29T18:00:00.000Z'
    }).appliedStateVersion,
    2
  );

  assert.throws(
    () =>
      createFallbackRecoveryRecord({
        failureReason: 'malformed_payload',
        fallbackNoticeText: 'notice',
        fallbackRecoveryId: 'recovery-1',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        refreshStatus: 'reconciled',
        stalePresentationCleared: false
      }),
    /stalePresentationCleared/
  );
  assert.equal(
    createFallbackRecoveryRecord({
      correctedSummaryMessage: 'corrected',
      failureReason: 'incomplete_payload',
      fallbackNoticeText: 'notice',
      fallbackRecoveryId: 'recovery-2',
      feedbackOutcomeId: 'feedback-2',
      recipientParticipantId: 'participant-1',
      recoveredAt: '2026-03-29T18:00:00.000Z',
      reconciledStateVersion: 3,
      refreshStatus: 'reconciled',
      stalePresentationCleared: true
    }).reconciledStateVersion,
    3
  );
  assert.throws(
    () =>
      createOpponentUsageReviewRecord({
        authoritativeStateVersion: -1,
        initiatingParticipantId: 'participant-2',
        matchId: 'match-1',
        powerupId: 'speed_up',
        recordedAt: '2026-03-29T18:00:00.000Z',
        reviewRecordId: 'review-1',
        reviewSummary: 'A speed boost was used.',
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      }),
    /authoritativeStateVersion/
  );
  assert.throws(
    () =>
      createOpponentUsageReviewRecord({
        authoritativeStateVersion: 1,
        initiatingParticipantId: 'participant-2',
        matchId: 'match-1',
        powerupId: 'speed_up',
        recordedAt: '2026-03-29T18:00:00.000Z',
        reviewRecordId: 'review-2',
        reviewSummary: 'A speed boost was used.',
        sequenceNumber: 0,
        usageOutcomeId: 'usage-1'
      }),
    /sequenceNumber/
  );
  assert.equal(
    createOpponentUsagePresentationVariant({
      effectText: 'Their timer changed.',
      headlineText: 'Opponent used Speed Up',
      presentationVariantId: 'variant-1',
      recipientParticipantId: 'participant-1',
      usageOutcomeId: 'usage-1',
      variantType: 'rich_notice'
    }).renderedAt,
    null
  );

  assert.throws(
    () =>
      createPowerupSyncRetention({
        expiresAt: null,
        matchId: 'match-1',
        retainedAt: '2026-03-29T18:00:00.000Z',
        retainedForParticipantIds: [],
        snapshotAvailable: true,
        stateVersion: -1
    }),
    /stateVersion/
  );
  assert.equal(
    createPowerupSyncRetention({
      expiresAt: null,
      matchId: 'match-1',
      retainedAt: '2026-03-29T18:00:00.000Z',
      retainedForParticipantIds: ['participant-1'],
      snapshotAvailable: false,
      stateVersion: 0
    }).snapshotAvailable,
    false
  );
  assert.throws(
    () =>
      createPowerupTargetEvaluation({
        activationRequestId: 'activation-1',
        evaluatedAt: '2026-03-29T18:00:00.000Z',
        failureReason: 'bad_reason',
        targetRequired: false,
        targetValid: true
    }),
    /failureReason/
  );
  const targetEvaluation = createPowerupTargetEvaluation({
    activationRequestId: 'activation-1',
    evaluatedAt: '2026-03-29T18:00:00.000Z',
    failureReason: 'target_not_required',
    targetRequired: false,
    targetValid: false
  });
  assert.equal(targetEvaluation.targetRequired, false);
  assert.equal(targetEvaluation.targetValid, false);
  assert.throws(
    () =>
      createPowerupTimingWindow({
        evaluatedAt: '2026-03-29T18:00:00.000Z',
        matchId: 'match-1',
        participantId: 'participant-1',
        powerupId: 'speed_up',
        timerRemainingMs: -1,
        turnOwnerParticipantId: 'participant-1',
        windowOpen: false,
        windowType: 'default_active_turn'
    }),
    /timerRemainingMs/
  );
  assert.equal(
    createPowerupTimingWindow({
      evaluatedAt: '2026-03-29T18:00:00.000Z',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerupId: 'speed_up',
      timerRemainingMs: 0,
      turnOwnerParticipantId: 'participant-2',
      windowOpen: false,
      windowType: 'default_active_turn'
    }).windowOpen,
    false
  );

  const conflictClock = createFakeClock('2026-03-29T18:00:00.000Z');
  const conflictPolicy = createPowerupConflictPolicy({
    clock: {
      now: () => conflictClock.now()
    },
    conflictWindowMs: 1000
  });
  assert.deepEqual(
    conflictPolicy.evaluateCandidate({
      conflictGroup: '   ',
      matchId: 'match-1',
      requestedAt: '2026-03-29T18:00:00.000Z'
    }),
    {
      allowed: true,
      reason: null
    }
  );
  conflictPolicy.recordAccepted({
    conflictGroup: 'speed',
    matchId: 'match-1',
    stateVersion: 2
  });
  assert.equal(conflictPolicy.getDebugSnapshot().length, 1);
  assert.equal(
    conflictPolicy.evaluateCandidate({
      conflictGroup: 'speed',
      matchId: 'match-1',
      requestedAt: '2026-03-29T18:00:00.500Z'
    }).allowed,
    false
  );
  assert.equal(
    conflictPolicy.evaluateCandidate({
      conflictGroup: 'speed',
      matchId: 'match-1',
      requestedAt: '2026-03-29T18:00:02.000Z'
    }).allowed,
    true
  );
  conflictPolicy.clearMatch({
    matchId: 'match-1'
  });
  assert.deepEqual(conflictPolicy.getDebugSnapshot(), []);

  const versionService = createPowerupStateVersionService();
  assert.equal(versionService.getCurrentVersion({ matchId: 'match-1' }), 0);
  assert.throws(
    () =>
      versionService.initializeMatch({
        matchId: 'match-1',
        stateVersion: -1
      }),
    /stateVersion/
  );
  versionService.initializeMatch({
    matchId: 'match-1',
    stateVersion: 3
  });
  assert.equal(versionService.advance({ matchId: 'match-1' }), 4);
  versionService.clearMatch({
    matchId: 'match-1'
  });
  assert.equal(versionService.getCurrentVersion({ matchId: 'match-1' }), 0);

  const validationClock = {
    now: () => new Date('2026-03-29T18:00:00.000Z')
  };
  const validationService = createMatchPowerupValidationService({
    clock: validationClock,
    validateGraphRelationship: () => false
  });
  const availabilityService = createMatchPowerupAvailabilityService({
    clock: validationClock
  });
  assert.equal(
    availabilityService.evaluateAvailability({
      matchSnapshot: {
        currentTurnOwnerParticipantId: 'participant-1',
        matchId: 'match-1',
        matchStateAllowsPowerups: true,
        turnTimerRemainingMs: 5000
      },
      participantId: 'participant-1',
      powerup: {
        powerupId: 'speed_up',
        remainingUses: 1
      }
    }).timingWindow.windowType,
    'default_active_turn'
  );
  assert.equal(
    validationService.evaluateTarget({
      activationRequestId: 'activation-1',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerup: {
        powerupId: 'speed_up',
        requiresGraphValidation: false,
        requiresTarget: false
      },
      target: {
        participantId: 'participant-2'
      }
    }).failureReason,
    'target_not_required'
  );
  assert.equal(
    validationService.evaluateTarget({
      activationRequestId: 'activation-2',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerup: {
        powerupId: 'block',
        requiresGraphValidation: false,
        requiresTarget: true
      },
      target: null
    }).failureReason,
    'target_missing'
  );
  assert.equal(
    validationService.evaluateTarget({
      activationRequestId: 'activation-3',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerup: {
        powerupId: 'block',
        requiresGraphValidation: false,
        requiresTarget: true,
        validTargetParticipantIds: ['participant-2']
      },
      target: {
        participantId: 'participant-3'
      }
    }).failureReason,
    'target_invalid_for_match_state'
  );
  assert.equal(
    validationService.evaluateTarget({
      activationRequestId: 'activation-4',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerup: {
        powerupId: 'block',
        requiresGraphValidation: false,
        requiresTarget: true
      },
      target: {
        valid: false
      }
    }).failureReason,
    'target_invalid_for_match_state'
  );
  assert.equal(
    validationService.evaluateTarget({
      activationRequestId: 'activation-5',
      matchId: 'match-1',
      participantId: 'participant-1',
      powerup: {
        powerupId: 'block',
        requiresGraphValidation: true,
        requiresTarget: true
      },
      target: {
        participantId: 'participant-2'
      }
    }).targetValid,
    false
  );

  const resyncService = createMatchPowerupResyncService({
    clock: validationClock
  });
  assert.equal(
    resyncService.getLatestSnapshot({
      matchId: 'missing-match'
    }),
    null
  );
  const retained = resyncService.retainLatestSnapshot({
    matchId: 'match-1',
    retainedForParticipantIds: ['participant-1'],
    state: {
      nested: {
        value: 1
      }
    },
    stateVersion: 2
  });
  retained.snapshot.state.nested.value = 99;
  assert.equal(
    resyncService.getLatestSnapshot({
      matchId: 'match-1'
    }).snapshot.state.nested.value,
    1
  );
  resyncService.clearMatch({
    matchId: 'match-1'
  });
  assert.equal(resyncService.getLatestSnapshot({ matchId: 'match-1' }), null);

  const historyService = createPowerupHistoryService({
    clock: validationClock
  });
  assert.equal(
    historyService.sortEntries([
      {
        historyEntryId: 'b',
        recordedAt: '2026-03-29T18:00:00.000Z'
      },
      {
        historyEntryId: 'a',
        recordedAt: '2026-03-29T18:00:00.000Z'
      }
    ])[0].historyEntryId,
    'a'
  );

  const presentationService = createOpponentUsagePresentationService();
  assert.equal(presentationService.sanitizeText(null), '');
});

test('match powerup controller covers request validation, success handlers, and error forwarding', async () => {
  const nextCalls = [];
  const controller = createMatchPowerupController({
    matchPowerupActivationService: {
      activatePowerup(input) {
        return {
          body: {
            normalizedPowerupId: input.powerupId,
            target: input.target
          },
          httpStatus: 202
        };
      },
      getParticipantPowerupInventory() {
        return {
          body: {
            inventory: true
          },
          httpStatus: 200
        };
      },
      getParticipantPowerups() {
        return {
          body: {
            powerups: true
          },
          httpStatus: 200
        };
      },
      resyncParticipant() {
        return {
          body: {
            synced: true
          },
          httpStatus: 200
        };
      }
    }
  });

  const invalidPowerupResponse = createMockResponse();
  await controller.activatePowerup(
    {
      body: {},
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    invalidPowerupResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1) instanceof ApiError, true);

  const invalidRequestIdResponse = createMockResponse();
  await controller.activatePowerup(
    {
      body: {
        activationRequestId: 123,
        powerupId: 'speed_up'
      },
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    invalidRequestIdResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1) instanceof ApiError, true);

  const activateResponse = createMockResponse();
  await controller.activatePowerup(
    {
      body: {
        powerupId: '  speed_up  ',
        target: 'not-an-object'
      },
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    activateResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(activateResponse.statusCode, 202);
  assert.equal(activateResponse.payload.normalizedPowerupId, 'speed_up');
  assert.equal(activateResponse.payload.target, null);

  const inventoryResponse = createMockResponse();
  await controller.getPowerupInventory(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    inventoryResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(inventoryResponse.payload.inventory, true);

  const powerupsResponse = createMockResponse();
  await controller.getPowerups(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    powerupsResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(powerupsResponse.payload.powerups, true);

  const resyncResponse = createMockResponse();
  await controller.resyncPowerups(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    resyncResponse,
    (error) => nextCalls.push(error)
  );
  assert.equal(resyncResponse.payload.synced, true);

  const failingController = createMatchPowerupController({
    matchPowerupActivationService: {
      getParticipantPowerupInventory() {
        throw new Error('powerup-inventory-failed');
      },
      getParticipantPowerups() {
        throw new Error('powerup-list-failed');
      },
      resyncParticipant() {
        throw new Error('powerup-resync-failed');
      }
    }
  });
  await failingController.getPowerupInventory(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1)?.message, 'powerup-inventory-failed');
  await failingController.getPowerups(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1)?.message, 'powerup-list-failed');
  await failingController.resyncPowerups(
    {
      matchPowerupParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1)?.message, 'powerup-resync-failed');
});

test('feedback and opponent usage access middleware reject malformed guest authentication headers', async () => {
  const feedbackMiddleware = createRequireMatchFeedbackAccess({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    },
    powerupFeedbackService: {
      hasMatchParticipant() {
        return false;
      }
    }
  })();
  const feedbackError = await runMiddleware(feedbackMiddleware, {
    headers: {
      'x-guest-session-id': 'guest-1'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(feedbackError?.errorCode, 'MATCH_POWERUP_FEEDBACK_AUTHENTICATION_REQUIRED');

  const opponentUsageMiddleware = createRequireOpponentUsageAccess({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    },
    opponentPowerupUsageService: {
      hasMatchParticipant() {
        return false;
      }
    }
  })();
  const opponentUsageError = await runMiddleware(opponentUsageMiddleware, {
    headers: {
      'x-guest-session-id': 'guest-1'
    },
    params: {
      matchId: 'match-1'
    }
  });
  assert.equal(opponentUsageError?.errorCode, 'MATCH_OPPONENT_USAGE_AUTHENTICATION_REQUIRED');
});

test('match powerup participant middleware covers trust, runtime seeding, invalid loadouts, and denial paths', async () => {
  const seededMatches = [];
  const knownParticipants = new Set();
  const middleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      },
      hasMatchParticipant({ participantId }) {
        return knownParticipants.has(participantId);
      },
      seedMatch(input) {
        seededMatches.push(input);
        for (const participantId of input.participants) {
          knownParticipants.add(participantId);
        }
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        return {
          activeTurnParticipantId: 'participant-2',
          matchMode: 'private_lobby',
          participants: [
            {
              participantId: 'participant-1',
              selectedPowerupIds: ['block', ' ', null, 'block', 'speed_up']
            },
            {
              participantId: 'participant-2',
              selectedPowerupIds: ['mystery']
            }
          ],
          status: 'active',
          turnTimerSeconds: 45
        };
      }
    }
  });

  const trustedRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-seeded'
    }
  };
  const trustedError = await runMiddleware(middleware, trustedRequest);
  assert.equal(trustedError, null);
  assert.equal(trustedRequest.matchPowerupParticipant.participantId, 'participant-1');
  assert.equal(seededMatches.length, 1);
  assert.equal(seededMatches[0].powerupsByParticipant['participant-1'][0].powerupId, 'block');
  assert.equal(seededMatches[0].powerupsByParticipant['participant-1'][0].remainingUses, 2);
  assert.equal(seededMatches[0].powerupsByParticipant['participant-1'][0].requiresTarget, true);
  assert.equal(
    seededMatches[0].powerupsByParticipant['participant-1'][1].timingWindowType,
    'custom_powerup_window'
  );
  assert.equal(
    seededMatches[0].powerupsByParticipant['participant-2'][0].effectSummary,
    'mystery activated.'
  );

  const forbiddenMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'forbidden',
          status: 403
        });
      },
      getMatch() {
        return {
          participants: [
            {
              participantId: 'participant-1'
            }
          ]
        };
      }
    }
  });
  const forbiddenError = await runMiddleware(forbiddenMiddleware, {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-forbidden'
    }
  });
  assert.equal(forbiddenError?.status, 403);
  assert.equal(forbiddenError?.errorCode, 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN');

  const passthroughMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {
        throw new Error('runtime exploded');
      },
      getMatch() {
        return {
          participants: [
            {
              participantId: 'participant-1'
            }
          ]
        };
      }
    }
  });
  const passthroughError = await runMiddleware(passthroughMiddleware, {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-passthrough-error'
    }
  });
  assert.equal(passthroughError?.message, 'runtime exploded');

  const emptyRuntimeMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      },
      hasMatchParticipant() {
        return false;
      },
      seedMatch() {
        throw new Error('should-not-seed');
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        return {
          participants: [
            {
              participantId: '   '
            }
          ]
        };
      }
    }
  });
  const emptyRuntimeError = await runMiddleware(emptyRuntimeMiddleware, {
    headers: {
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-empty'
    }
  });
  assert.equal(emptyRuntimeError?.status, 403);

  const noSeedSupportMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    }
  });
  const noSeedSupportError = await runMiddleware(noSeedSupportMiddleware, {
    headers: {
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-no-runtime'
    }
  });
  assert.equal(noSeedSupportError?.status, 403);

  const alreadySeededMatches = [];
  const alreadySeededMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return {
          matchId: 'match-already-seeded'
        };
      },
      hasMatchParticipant() {
        return true;
      },
      seedMatch(input) {
        alreadySeededMatches.push(input);
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        throw new Error('should-not-read-runtime-when-already-seeded');
      }
    }
  });
  const alreadySeededRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-already-seeded'
    }
  };
  const alreadySeededError = await runMiddleware(alreadySeededMiddleware, alreadySeededRequest);
  assert.equal(alreadySeededError, null);
  assert.equal(alreadySeededRequest.matchPowerupParticipant.participantId, 'participant-1');
  assert.deepEqual(alreadySeededMatches, []);

  const missingRuntimeParticipantsMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      },
      hasMatchParticipant() {
        return false;
      },
      seedMatch() {
        throw new Error('should-not-seed-missing-runtime');
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        return null;
      }
    }
  });
  const missingRuntimeParticipantsError = await runMiddleware(missingRuntimeParticipantsMiddleware, {
    headers: {
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-missing-runtime'
    }
  });
  assert.equal(missingRuntimeParticipantsError?.status, 403);

  const unsupportedRoleMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'service-1',
          role: 'backend_service',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    }
  });
  const unsupportedRoleError = await runMiddleware(unsupportedRoleMiddleware, {
    headers: {
      'x-session-id': 'session-unsupported'
    },
    params: {
      matchId: 'match-unsupported-role'
    }
  });
  assert.equal(unsupportedRoleError?.status, 403);

  const guestWithoutSessionMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      hasMatchParticipant() {
        return false;
      }
    }
  });
  const guestWithoutSessionError = await runMiddleware(guestWithoutSessionMiddleware, {
    headers: {
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-missing-guest-session'
    }
  });
  assert.equal(guestWithoutSessionError?.status, 401);

  const guestKnownParticipants = new Set();
  const guestSeededMatches = [];
  const guestSuccessMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        return {
          guestSessionId,
          status: 'active'
        };
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      },
      hasMatchParticipant({ participantId }) {
        return guestKnownParticipants.has(participantId);
      },
      seedMatch(input) {
        guestSeededMatches.push(input);
        for (const participantId of input.participants) {
          guestKnownParticipants.add(participantId);
        }
      }
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        return {
          matchMode: 'private_lobby',
          participants: [
            {
              participantId: 'guest:guest-42',
              selectedPowerupIds: []
            }
          ],
          status: 'paused',
          turnTimerSeconds: 'not-a-number'
        };
      }
    }
  });
  const guestSuccessRequest = {
    headers: {
      'x-guest-session-id': 'guest-42',
      'x-match-participant-id': 'guest:guest-42',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-guest-seeded'
    }
  };
  const guestSuccessError = await runMiddleware(guestSuccessMiddleware, guestSuccessRequest);
  assert.equal(guestSuccessError, null);
  assert.equal(guestSuccessRequest.matchPowerupParticipant.participantId, 'guest:guest-42');
  assert.equal(guestSeededMatches.length, 1);
  assert.equal(guestSeededMatches[0].currentTurnOwnerParticipantId, 'guest:guest-42');
  assert.equal(guestSeededMatches[0].turnTimerRemainingMs, 30000);
  assert.equal(guestSeededMatches[0].matchStateAllowsPowerups, false);

  const seedWithoutHydrationMiddleware = createMatchPowerupRequireParticipant({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'registered-1',
          role: 'registered_user',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    },
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return null;
      },
      hasMatchParticipant() {
        return false;
      },
      seedMatch() {}
    },
    matchRuntimeService: {
      authorizeParticipantActor() {},
      getMatch() {
        return {
          activeTurnParticipantId: 'participant-1',
          participants: [
            {
              participantId: 'participant-1',
              selectedPowerupIds: []
            }
          ],
          status: 'active',
          turnTimerSeconds: 15
        };
      }
    }
  });
  const seedWithoutHydrationError = await runMiddleware(seedWithoutHydrationMiddleware, {
    headers: {
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-seed-without-hydration'
    }
  });
  assert.equal(seedWithoutHydrationError?.status, 403);
});

test('match powerup activation, feedback, and opponent usage services cover remaining small branches', () => {
  const clock = createFakeClock('2026-03-29T18:00:00.000Z');
  const powerupGateway = createMatchPowerupGateway();
  powerupGateway.publishActivationRejected({
    activationRequestId: 'activation-1',
    matchId: 'match-gateway',
    message: 'rejected',
    outcome: 'rejected_conflict',
    recipientParticipantIds: ['participant-1']
  });
  assert.equal(powerupGateway.getEventLog('match-gateway').length, 1);
  powerupGateway.clearMatch('match-gateway');
  assert.deepEqual(powerupGateway.getEventLog('match-gateway'), []);

  const activationService = createMatchPowerupActivationService({
    clock: {
      now: () => clock.now()
    },
    matchPowerupAvailabilityService: createMatchPowerupAvailabilityService({
      clock: {
        now: () => clock.now()
      }
    }),
    matchPowerupGateway: powerupGateway,
    matchPowerupResyncService: createMatchPowerupResyncService({
      clock: {
        now: () => clock.now()
      }
    }),
    matchPowerupValidationService: createMatchPowerupValidationService({
      clock: {
        now: () => clock.now()
      }
    }),
    powerupConflictPolicy: createPowerupConflictPolicy({
      clock: {
        now: () => clock.now()
      }
    }),
    powerupStateVersionService: createPowerupStateVersionService()
  });
  assert.equal(
    activationService.setPostApplyFailure({
      matchId: 'missing-match',
      powerupId: 'speed_up',
      value: true
    }),
    false
  );
  assert.equal(
    activationService.setApplyValidationFailure({
      matchId: 'missing-match',
      powerupId: 'speed_up',
      value: true
    }),
    false
  );
  assert.equal(
    activationService.setMatchStateAllowsPowerups({
      matchId: 'missing-match',
      value: true
    }),
    false
  );
  assert.equal(
    activationService.setTurnState({
      currentTurnOwnerParticipantId: 'participant-1',
      matchId: 'missing-match',
      turnTimerRemainingMs: 1000
    }),
    false
  );
  assert.equal(
    activationService.getParticipantPowerupInventory({
      matchId: 'missing-match',
      participantId: 'participant-1'
    }).httpStatus,
    403
  );
  assert.equal(
    activationService.getParticipantPowerups({
      matchId: 'missing-match',
      participantId: 'participant-1'
    }).httpStatus,
    403
  );
  assert.deepEqual(
    activationService.getMatchPowerupLogEntries({
      matchId: 'missing-match'
    }),
    []
  );
  assert.deepEqual(
    activationService.getOperatorAlerts({
      matchId: 'missing-match'
    }),
    []
  );
  activationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-1',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          displayName: 'Speed Up',
          effectSummary: 'Speed up activated.',
          powerupId: 'speed_up',
          remainingUses: 1
        }
      ]
    }
  });
  assert.equal(
    activationService.setApplyValidationFailure({
      matchId: 'match-1',
      powerupId: 'speed_up',
      value: true
    }),
    true
  );
  assert.equal(
    activationService.setApplyValidationFailure({
      matchId: 'match-1',
      powerupId: 'speed_up',
      value: false
    }),
    true
  );
  assert.equal(
    activationService.setMatchStateAllowsPowerups({
      matchId: 'match-1',
      value: true
    }),
    true
  );
  assert.equal(
    activationService.setPostApplyFailure({
      matchId: 'match-1',
      powerupId: 'speed_up',
      value: true
    }),
    true
  );
  assert.equal(
    activationService.setPostApplyFailure({
      matchId: 'match-1',
      powerupId: 'speed_up',
      value: false
    }),
    true
  );
  assert.equal(
    activationService.setTurnState({
      currentTurnOwnerParticipantId: 'participant-2',
      matchId: 'match-1',
      turnTimerRemainingMs: 9000
    }),
    true
  );

  const feedbackGateway = createMatchPowerupFeedbackGateway();
  const feedbackService = createPowerupFeedbackService({
    clock: {
      now: () => clock.now()
    },
    matchPowerupFeedbackGateway: feedbackGateway,
    powerupFallbackRecoveryService: createPowerupFallbackRecoveryService({
      clock: {
        now: () => clock.now()
      },
      matchPowerupFeedbackGateway: feedbackGateway
    }),
    powerupFeedbackAudienceService: createPowerupFeedbackAudienceService(),
    powerupHistoryService: createPowerupHistoryService({
      clock: {
        now: () => clock.now()
      }
    }),
    powerupReconnectSyncService: createPowerupReconnectSyncService({
      clock: {
        now: () => clock.now()
      },
      matchPowerupFeedbackGateway: feedbackGateway
    })
  });
  assert.equal(
    feedbackService.recoverFeedback({
      failureReason: 'malformed_payload',
      feedbackOutcomeId: 'missing-feedback',
      matchId: 'missing-match',
      participantId: 'participant-1'
    }),
    null
  );

  const opponentUsageService = createOpponentPowerupUsageService({
    clock: {
      now: () => clock.now()
    },
    opponentPowerupUsageGateway: createOpponentPowerupUsageGateway(),
    opponentUsageAudienceService: createOpponentUsageAudienceService(),
    opponentUsagePresentationService: createOpponentUsagePresentationService(),
    opponentUsageReconnectService: createOpponentUsageReconnectService(),
    opponentUsageReviewService: createOpponentUsageReviewService()
  });
  opponentUsageService.seedMatch({
    matchId: 'match-opponent',
    participants: ['participant-1'],
    state: {
      board: 'ready'
    },
    stateVersion: Number.NaN
  });
  assert.equal(
    opponentUsageService.getReconnectSummary({
      matchId: 'match-opponent',
      participantId: 'participant-1'
    }).stateSnapshot.board,
    'ready'
  );
});

test('feedback and opponent usage controllers cover snapshot fallbacks and participant validation', async () => {
  const nextCalls = [];
  const feedbackController = createPowerupFeedbackController({
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return {
          state: null,
          stateVersion: 'invalid'
        };
      }
    },
    powerupFeedbackService: {
      getReconnectSummary({ stateSnapshot, stateVersion }) {
        return {
          stateSnapshot,
          stateVersion
        };
      }
    }
  });
  const feedbackResponse = createMockResponse();
  await feedbackController.getReconnectSummary(
    {
      matchFeedbackActor: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    feedbackResponse,
    (error) => nextCalls.push(error)
  );
  assert.deepEqual(feedbackResponse.payload.stateSnapshot, {});
  assert.equal(feedbackResponse.payload.stateVersion, 0);

  await feedbackController.getReconnectSummary(
    {
      matchFeedbackActor: {
        participantId: null
      },
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1)?.status, 403);

  const usageController = createOpponentPowerupUsageController({
    matchPowerupActivationService: {},
    opponentPowerupUsageService: {
      getReconnectSummary({ stateSnapshot, stateVersion }) {
        return {
          stateSnapshot,
          stateVersion
        };
      }
    }
  });
  const usageResponse = createMockResponse();
  await usageController.getReconnectSummary(
    {
      opponentUsageActor: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1'
      }
    },
    usageResponse,
    (error) => nextCalls.push(error)
  );
  assert.deepEqual(usageResponse.payload.stateSnapshot, {});
  assert.equal(usageResponse.payload.stateVersion, 0);

  const fallbackSnapshotUsageController = createOpponentPowerupUsageController({
    matchPowerupActivationService: {
      getDebugSnapshot() {
        return {
          state: undefined,
          stateVersion: 'bad-version'
        };
      }
    },
    opponentPowerupUsageService: {
      getReconnectSummary({ stateSnapshot, stateVersion }) {
        return {
          stateSnapshot,
          stateVersion
        };
      }
    }
  });
  const fallbackSnapshotUsageResponse = createMockResponse();
  await fallbackSnapshotUsageController.getReconnectSummary(
    {
      opponentUsageActor: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-2'
      }
    },
    fallbackSnapshotUsageResponse,
    (error) => nextCalls.push(error)
  );
  assert.deepEqual(fallbackSnapshotUsageResponse.payload.stateSnapshot, {});
  assert.equal(fallbackSnapshotUsageResponse.payload.stateVersion, 0);

  await usageController.getReconnectSummary(
    {
      opponentUsageActor: {},
      params: {
        matchId: 'match-1'
      }
    },
    createMockResponse(),
    (error) => nextCalls.push(error)
  );
  assert.equal(nextCalls.at(-1)?.status, 403);
});

test('match turn websocket server relays feedback and opponent usage events and handles large payloads', async () => {
  const turnGateway = createMatchPowerupGateway();
  const feedbackGateway = createMatchPowerupFeedbackGateway();
  const usageGateway = createOpponentPowerupUsageGateway();
  const socket = createFakeSocket();

  const server = createMatchTurnWebSocketServer({
    app: {
      locals: {
        matchPowerupContext: {
          realtime: {
            matchPowerupFeedbackGateway: feedbackGateway,
            matchPowerupGateway: turnGateway,
            opponentPowerupUsageGateway: usageGateway
          }
        },
        validationContext: {
          realtime: {
            turnChannel: {
              subscribe() {
                return () => {};
              }
            }
          },
          services: {
            matchSubmissionAuthGuard: {
              requireActiveParticipant() {
                return (requestLike, _response, next) => {
                  requestLike.matchActor = {
                    accountId: 'account-1'
                  };
                  requestLike.matchParticipant = {
                    participantId: 'participant-1'
                  };
                  next();
                };
              }
            },
            matchTurnStateService: {
              getTurnState() {
                return {
                  currentParticipantId: 'participant-1',
                  matchId: 'match-1',
                  remainingMs: 5000,
                  serverTimestamp: '2026-03-29T18:00:00.000Z',
                  turnId: 'turn-1'
                };
              }
            }
          }
        }
      }
    }
  });

  assert.equal(
    await server.handleUpgrade(
      {
        headers: {
          host: 'localhost',
          'sec-websocket-key': 'powerup-ws-key',
          upgrade: 'websocket'
        },
        url: '/ws/matches/match-1/turn-state?participantId=participant-1&sessionId=session-1'
      },
      socket
    ),
    true
  );

  feedbackGateway.publishPowerupFeedback({
    matchId: 'match-1',
    payload: {
      effectSummary: 'summary',
      recipientParticipantId: 'participant-1'
    },
    recipientParticipantId: 'participant-1'
  });
  turnGateway.publishStateApplied({
    affectedParticipantIds: ['participant-1'],
    matchId: 'match-1',
    powerupId: 'speed_up',
    stateVersion: 2
  });
  turnGateway.publishActivationRejected({
    activationRequestId: 'activation-2',
    matchId: 'match-1',
    message: 'ignored',
    outcome: 'rejected_conflict',
    recipientParticipantIds: ['participant-other']
  });
  usageGateway.publishReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-1',
    summary: {
      detail: 'x'.repeat(70_000)
    }
  });

  assert.equal(socket.writes.length >= 3, true);
  assert.equal(socket.writes.at(-1)[1], 127);
});

test('app-level powerup list team resolver returns sorted unique team-season options for the current player', () => {
  const clock = createFakeClock('2026-03-29T18:00:00.000Z');
  const { context } = createTestApp({
    now: () => clock.now()
  });

  context.graph.repository.upsertCanonicalPlayer({
    canonicalPlayerId: '8478402',
    displayName: 'Connor McDavid',
    normalizedName: 'connor mcdavid',
    sourceAttributes: {
      currentTeamId: '22'
    }
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '8477934',
    supportingGameId: '2025000001',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22',
    sourceAttributes: {
      teamAbbrev: 'EDM'
    }
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '8475786',
    supportingGameId: '2024000001',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2024-2025',
    supportingTeamId: '1',
    sourceAttributes: {
      teamAbbrev: 'NJD'
    }
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '8476454',
    supportingGameId: '2025000002',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22',
    sourceAttributes: {
      teamAbbrev: 'EDM'
    }
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '8477000',
    supportingGameId: '2025000004',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '99',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '8483512',
    supportingGameId: '2025000003',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '',
    supportingTeamId: '',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '9000001',
    playerBId: '9000002',
    supportingGameId: '2025000005',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '55',
    sourceAttributes: {}
  });

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-list-teams',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-list-teams',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1
        }
      ]
    }
  });

  const result = context.matchPowerup.services.matchPowerupActivationService.getParticipantPowerups({
    matchId: 'match-list-teams',
    participantId: 'participant-1'
  });

  assert.equal(result.httpStatus, 200);
  assert.equal(result.body.listTeamsResult.currentPlayerDisplayName, 'Connor McDavid');
  assert.deepEqual(
    result.body.listTeamsResult.teams.map((entry) => [entry.seasonLabel, entry.teamId]),
    [
      ['2025-2026', '99'],
      ['2025-2026', '22'],
      ['2024-2025', '1']
    ]
  );
});

test('powerup helper services cover state-version defaults, reconnect updates, and history ordering', () => {
  const clock = createFakeClock('2026-03-29T18:00:00.000Z');
  const historyService = createPowerupHistoryService({
    clock: {
      now: () => clock.now()
    }
  });
  assert.deepEqual(
    historyService.sortEntries([
      {
        historyEntryId: 'b',
        recordedAt: '2026-03-29T18:00:02.000Z'
      },
      {
        historyEntryId: 'a',
        recordedAt: '2026-03-29T18:00:01.000Z'
      }
    ]).map((entry) => entry.historyEntryId),
    ['a', 'b']
  );

  const stateVersionService = createPowerupStateVersionService();
  assert.equal(
    stateVersionService.advance({
      matchId: 'match-state-default'
    }),
    1
  );

  const feedbackGateway = createMatchPowerupFeedbackGateway();
  const feedbackService = createPowerupFeedbackService({
    clock: {
      now: () => clock.now()
    },
    matchPowerupFeedbackGateway: feedbackGateway,
    powerupFallbackRecoveryService: createPowerupFallbackRecoveryService({
      clock: {
        now: () => clock.now()
      },
      matchPowerupFeedbackGateway: feedbackGateway
    }),
    powerupFeedbackAudienceService: createPowerupFeedbackAudienceService(),
    powerupHistoryService: historyService,
    powerupReconnectSyncService: createPowerupReconnectSyncService({
      clock: {
        now: () => clock.now()
      },
      matchPowerupFeedbackGateway: feedbackGateway
    })
  });
  feedbackService.recordSuccessfulOutcome({
    activationRequestId: 'activation-1',
    affectedParticipantIds: ['participant-1'],
    authoritativeStateVersion: 2,
    effectSummary: 'Timer changed.',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-feedback-history',
    participants: ['participant-1'],
    powerupDisplayName: 'Speed Up',
    powerupId: 'speed_up',
    stateSnapshot: {
      timerRemainingMs: 9_000
    }
  });
  feedbackService.recordSuccessfulOutcome({
    activationRequestId: 'activation-2',
    affectedParticipantIds: ['participant-1'],
    authoritativeStateVersion: 1,
    effectSummary: 'History changed.',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-feedback-history',
    participants: ['participant-1'],
    powerupDisplayName: 'List Teams',
    powerupId: 'list_teams',
    stateSnapshot: {
      teamsVisible: true
    }
  });
  assert.equal(
    feedbackService.getHistory({
      matchId: 'match-feedback-history'
    })[0].powerupId,
    'list_teams'
  );
  const staleSummary = feedbackService.getReconnectSummary({
    matchId: 'match-feedback-history',
    participantId: 'participant-1',
    stateSnapshot: {
      stale: true
    },
    stateVersion: 0
  });
  assert.equal('stale' in staleSummary.stateSnapshot, false);

  const usageService = createOpponentPowerupUsageService({
    clock: {
      now: () => clock.now()
    },
    opponentPowerupUsageGateway: createOpponentPowerupUsageGateway(),
    opponentUsageAudienceService: createOpponentUsageAudienceService(),
    opponentUsagePresentationService: createOpponentUsagePresentationService(),
    opponentUsageReconnectService: createOpponentUsageReconnectService(),
    opponentUsageReviewService: createOpponentUsageReviewService()
  });
  usageService.seedMatch({
    matchId: 'match-opponent-update',
    participants: ['participant-1'],
    state: {
      turn: 1
    },
    stateVersion: 1
  });
  const reconnectSummary = usageService.getReconnectSummary({
    matchId: 'match-opponent-update',
    participantId: 'participant-1',
    stateSnapshot: {
      turn: 2
    },
    stateVersion: 2
  });
  assert.equal(reconnectSummary.stateSnapshot.turn, 2);
});

test('match powerup edge helpers cover default validation, fallback records, missing participants, and conflict defaults', () => {
  const clock = createFakeClock('2026-03-29T19:00:00.000Z');

  const validationService = createMatchPowerupValidationService({
    clock: {
      now: () => clock.now()
    }
  });
  const noOpTargetEvaluation = validationService.evaluateTarget({
    activationRequestId: 'activation-default-graph',
    matchId: 'match-validation-default',
    participantId: 'participant-1',
    powerup: {
      powerupId: 'speed_up',
      requiresGraphValidation: true,
      requiresTarget: true
    },
    target: {
      participantId: 'participant-2'
    }
  });
  assert.equal(noOpTargetEvaluation.targetValid, true);

  const fallbackRecord = createFallbackRecoveryRecord({
    failureReason: 'malformed_payload',
    fallbackNoticeText: 'Fallback notice',
    fallbackRecoveryId: 'fallback-1',
    feedbackOutcomeId: 'outcome-1',
    recipientParticipantId: 'participant-1',
    refreshStatus: 'pending'
  });
  assert.equal(fallbackRecord.correctedSummaryMessage, null);
  assert.equal(fallbackRecord.recoveredAt, null);
  assert.equal(fallbackRecord.reconciledStateVersion, null);

  const conflictPolicy = createPowerupConflictPolicy({
    clock: {
      now: () => clock.now()
    }
  });
  assert.deepEqual(
    conflictPolicy.evaluateCandidate({
      conflictGroup: 'shared-slot',
      matchId: 'match-conflict-default',
      requestedAt: '2026-03-29T19:00:00.000Z'
    }),
    {
      allowed: true,
      reason: null
    }
  );

  const activationService = createMatchPowerupActivationService({
    clock: {
      now: () => clock.now()
    },
    matchPowerupAvailabilityService: createMatchPowerupAvailabilityService({
      clock: {
        now: () => clock.now()
      }
    }),
    matchPowerupGateway: createMatchPowerupGateway(),
    matchPowerupResyncService: createMatchPowerupResyncService({
      clock: {
        now: () => clock.now()
      }
    }),
    matchPowerupValidationService: validationService,
    powerupConflictPolicy: conflictPolicy,
    powerupStateVersionService: createPowerupStateVersionService()
  });
  activationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-participant-edges',
    participants: ['participant-1'],
    powerupsByParticipant: {}
  });
  assert.deepEqual(
    activationService.getRecoveryIncidents({
      matchId: 'match-participant-edges-missing'
    }),
    []
  );
  assert.equal(
    activationService.markParticipantConnected({
      matchId: 'match-participant-edges',
      participantId: 'participant-missing'
    }),
    false
  );
  assert.equal(
    activationService.markParticipantDisconnected({
      matchId: 'match-participant-edges',
      participantId: 'participant-missing'
    }),
    false
  );
  assert.equal(
    activationService.resyncParticipant({
      matchId: 'match-participant-edges',
      participantId: 'participant-missing'
    }).httpStatus,
    403
  );

  const usageService = createOpponentPowerupUsageService({
    clock: {
      now: () => clock.now()
    },
    opponentPowerupUsageGateway: createOpponentPowerupUsageGateway(),
    opponentUsageAudienceService: createOpponentUsageAudienceService(),
    opponentUsagePresentationService: createOpponentUsagePresentationService(),
    opponentUsageReconnectService: createOpponentUsageReconnectService(),
    opponentUsageReviewService: createOpponentUsageReviewService()
  });
  const summary = usageService.getReconnectSummary({
    matchId: 'match-opponent-runtime-edge',
    participantId: 'participant-1',
    stateSnapshot: {
      turn: 5
    },
    stateVersion: 5
  });
  assert.equal(summary.stateSnapshot.turn, 5);
});

test('app-level list teams resolver falls back to relationship scans and string team-id ordering', () => {
  const { context } = createTestApp();
  context.graph.repository.listTeamSeasonPairsForPlayer = undefined;

  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9000100',
    supportingGameId: '2025000100',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: 'A2',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '9000101',
    playerBId: '8478402',
    supportingGameId: '2025000101',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: 'A1',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9000102',
    supportingGameId: '2025000102',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '   ',
    supportingTeamId: 'A3',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9000103',
    supportingGameId: '2025000103',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: 'A2',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '9200000',
    playerBId: '9200001',
    supportingGameId: '2025000104',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: 'A4',
    sourceAttributes: {}
  });

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-list-teams-fallback',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-list-teams-fallback',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1
        }
      ]
    }
  });

  const result = context.matchPowerup.services.matchPowerupActivationService.getParticipantPowerups({
    matchId: 'match-list-teams-fallback',
    participantId: 'participant-1'
  });

  assert.equal(result.httpStatus, 200);
  assert.deepEqual(
    result.body.listTeamsResult.teams
      .filter((entry) => entry.teamId === 'A1' || entry.teamId === 'A2')
      .map((entry) => entry.teamId),
    ['A2', 'A1']
  );
});

test('app-level list teams resolver uses optimized empty-result fallback and filters duplicates or unrelated relationships', () => {
  const { context } = createTestApp();
  context.graph.repository.listTeamSeasonPairsForPlayer = () => [];

  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9100000',
    supportingGameId: '2025000200',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9100001',
    supportingGameId: '2025000201',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '9300000',
    playerBId: '9300001',
    supportingGameId: '2025000202',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '55',
    sourceAttributes: {}
  });
  context.graph.repository.upsertTeammateRelationship({
    playerAId: '8478402',
    playerBId: '9100002',
    supportingGameId: '2025000203',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '   ',
    supportingTeamId: '77',
    sourceAttributes: {}
  });

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-list-teams-optimized-fallback',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-list-teams-optimized-fallback',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1
        }
      ]
    }
  });

  const result = context.matchPowerup.services.matchPowerupActivationService.getParticipantPowerups({
    matchId: 'match-list-teams-optimized-fallback',
    participantId: 'participant-1'
  });

  assert.equal(result.httpStatus, 200);
  assert.deepEqual(
    result.body.listTeamsResult.teams.map((entry) => [entry.seasonLabel, entry.teamId]),
    [['2025-2026', '22']]
  );
});

test('app-level list teams resolver ignores invalid optimized pairs and returns null without a current player id', () => {
  const { context } = createTestApp();
  context.graph.repository.listTeamSeasonPairsForPlayer = () => [
    {
      seasonLabel: '2025-2026',
      teamId: '22'
    },
    {
      seasonLabel: '   ',
      teamId: '44'
    },
    {
      seasonLabel: '2024-2025',
      teamId: '   '
    }
  ];

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-list-teams-optimized-invalid',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-list-teams-optimized-invalid',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1
        }
      ]
    }
  });

  const optimizedResult = context.matchPowerup.services.matchPowerupActivationService.getParticipantPowerups({
    matchId: 'match-list-teams-optimized-invalid',
    participantId: 'participant-1'
  });
  assert.deepEqual(
    optimizedResult.body.listTeamsResult.teams.map((entry) => [entry.seasonLabel, entry.teamId]),
    [['2025-2026', '22']]
  );

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-2',
    currentPlayerId: '   ',
    matchId: 'match-list-teams-no-current-player',
    participants: [
      {
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-2'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-2',
    matchId: 'match-list-teams-no-current-player',
    participants: ['participant-2'],
    powerupsByParticipant: {
      'participant-2': [
        {
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1
        }
      ]
    }
  });

  const noCurrentPlayerResult = context.matchPowerup.services.matchPowerupActivationService.getParticipantPowerups({
    matchId: 'match-list-teams-no-current-player',
    participantId: 'participant-2'
  });
  assert.equal(noCurrentPlayerResult.body.listTeamsResult, null);
});

test('match powerup activation clones list-teams resolver output into runtime state and response payloads', () => {
  const { context } = createTestApp();
  context.graph.repository.listTeamSeasonPairsForPlayer = () => [
    {
      seasonLabel: '2025-2026',
      teamId: '22'
    }
  ];

  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-activate-list-teams',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1'
  });
  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: 'participant-1',
    matchId: 'match-activate-list-teams',
    participants: ['participant-1'],
    powerupsByParticipant: {
      'participant-1': [
        {
          defaultTimingWindowApplies: true,
          displayName: 'List Teams',
          effectSummary: 'List teams activated.',
          powerupId: 'list_teams',
          remainingUses: 1,
          requiresGraphValidation: false,
          requiresTarget: false,
          timingWindowType: 'default_active_turn'
        }
      ]
    }
  });

  const result = context.matchPowerup.services.matchPowerupActivationService.activatePowerup({
    activationRequestId: 'activation-list-teams',
    matchId: 'match-activate-list-teams',
    participantId: 'participant-1',
    powerupId: 'list_teams'
  });

  assert.equal(result.httpStatus, 200);
  assert.equal(result.body.outcome, 'consumed');
  assert.equal(result.body.listTeamsResult.currentPlayerDisplayName, 'Connor McDavid');

  result.body.listTeamsResult.currentPlayerDisplayName = 'Mutated Name';
  result.body.listTeamsResult.teams[0].teamId = 'mutated-team';

  const snapshot = context.matchPowerup.services.matchPowerupActivationService.getDebugSnapshot({
    matchId: 'match-activate-list-teams'
  });
  assert.equal(snapshot.state.lastPowerupActivation.listTeamsResult.currentPlayerDisplayName, 'Connor McDavid');
  assert.equal(snapshot.state.lastPowerupActivation.listTeamsResult.teams[0].teamId, '22');

  const replayed = context.matchPowerup.services.matchPowerupActivationService.activatePowerup({
    activationRequestId: 'activation-list-teams',
    matchId: 'match-activate-list-teams',
    participantId: 'participant-1',
    powerupId: 'list_teams'
  });
  assert.equal(replayed.body.listTeamsResult.currentPlayerDisplayName, 'Connor McDavid');
  assert.equal(replayed.body.listTeamsResult.teams[0].teamId, '22');
});

test('powerup feedback reconnect summary defaults missing snapshots and non-integer versions', () => {
  const feedbackService = createPowerupFeedbackService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway(),
    powerupFallbackRecoveryService: createPowerupFallbackRecoveryService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      }
    }),
    powerupFeedbackAudienceService: createPowerupFeedbackAudienceService(),
    powerupHistoryService: createPowerupHistoryService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      }
    }),
    powerupReconnectSyncService: createPowerupReconnectSyncService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      },
      matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway()
    })
  });

  const summary = feedbackService.getReconnectSummary({
    matchId: 'match-feedback-defaults',
    participantId: 'participant-1',
    stateVersion: Number.NaN
  });

  assert.deepEqual(summary.stateSnapshot, {});
  assert.equal(summary.participantId, 'participant-1');
});
