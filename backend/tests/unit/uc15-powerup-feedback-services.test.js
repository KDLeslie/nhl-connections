/* Purpose: Cover UC-15 feedback models and services, including validation and recovery branches, with deterministic unit tests. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { createAffectedMatchViewProjection } from '../../src/models/matchPowerups/affectedMatchViewProjection.js';
import { createFallbackRecoveryRecord } from '../../src/models/matchPowerups/fallbackRecoveryRecord.js';
import { createFeedbackDeliveryRecord } from '../../src/models/matchPowerups/feedbackDeliveryRecord.js';
import { createPartialEffectDetail } from '../../src/models/matchPowerups/partialEffectDetail.js';
import { createPowerupFeedbackOutcome } from '../../src/models/matchPowerups/powerupFeedbackOutcome.js';
import { createReconnectFeedbackSummary } from '../../src/models/matchPowerups/reconnectFeedbackSummary.js';
import { createMatchPowerupFeedbackGateway } from '../../src/realtime/matchPowerupFeedbackGateway.js';
import { createPowerupFallbackRecoveryService } from '../../src/services/matchPowerups/powerupFallbackRecoveryService.js';
import { createPowerupFeedbackAudienceService } from '../../src/services/matchPowerups/powerupFeedbackAudienceService.js';
import { createPowerupFeedbackService } from '../../src/services/matchPowerups/powerupFeedbackService.js';
import { createPowerupHistoryService } from '../../src/services/matchPowerups/powerupHistoryService.js';
import { createPowerupReconnectSyncService } from '../../src/services/matchPowerups/powerupReconnectSyncService.js';

function createFixedClock(iso) {
  let current = new Date(iso);
  return {
    advanceMs(value) {
      current = new Date(current.getTime() + value);
    },
    now() {
      return new Date(current);
    }
  };
}

test('UC-15 models validate required branches and normalize successful inputs', () => {
  assert.throws(
    () =>
      createPowerupFeedbackOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: 1,
        createdAt: '2026-03-28T20:00:00.000Z',
        effectSummary: 'summary',
        feedbackOutcomeId: 'feedback-1',
        headlineMessage: 'headline',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        outcomeType: 'unknown',
        powerupId: 'powerup-1'
      }),
    /outcomeType/
  );

  assert.throws(
    () =>
      createPowerupFeedbackOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: 1,
        createdAt: '2026-03-28T20:00:00.000Z',
        effectSummary: 'summary',
        feedbackOutcomeId: 'feedback-1',
        hasPartialEffect: false,
        headlineMessage: 'headline',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        outcomeType: 'partial_effect',
        powerupId: 'powerup-1'
      }),
    /partial_effect/
  );

  assert.throws(
    () =>
      createPowerupFeedbackOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: -1,
        createdAt: '2026-03-28T20:00:00.000Z',
        effectSummary: 'summary',
        feedbackOutcomeId: 'feedback-1',
        headlineMessage: 'headline',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        outcomeType: 'full_effect',
        powerupId: 'powerup-1'
      }),
    /authoritativeStateVersion/
  );

  assert.throws(
    () =>
      createFeedbackDeliveryRecord({
        deliveredAt: '2026-03-28T20:00:00.000Z',
        deliveryMode: 'live_state_only',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'unknown_role'
      }),
    /recipientRoleInOutcome/
  );

  assert.throws(
    () =>
      createFeedbackDeliveryRecord({
        deliveredAt: '2026-03-28T20:00:00.000Z',
        deliveryMode: 'unknown_mode',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      }),
    /deliveryMode/
  );

  assert.throws(
    () =>
      createFeedbackDeliveryRecord({
        deliveredAt: '2026-03-28T20:00:00.000Z',
        deliveryMode: 'live_state_only',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'unknown_status',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      }),
    /deliveryStatus/
  );

  assert.throws(
    () =>
      createFeedbackDeliveryRecord({
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'state_only_participant'
      }),
    /state-only/
  );

  assert.throws(
    () =>
      createFeedbackDeliveryRecord({
        deliveryMode: 'live_state_only',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'state_only_participant'
      }),
    /deliveredAt/
  );

  assert.throws(
    () =>
      createPartialEffectDetail({
        appliedEffects: [],
        constraintReason: 'reason',
        feedbackOutcomeId: 'feedback-1',
        unappliedEffects: ['x']
      }),
    /appliedEffects/
  );

  assert.throws(
    () =>
      createPartialEffectDetail({
        appliedEffects: ['x'],
        constraintReason: 'reason',
        feedbackOutcomeId: 'feedback-1',
        unappliedEffects: []
      }),
    /unappliedEffects/
  );

  assert.throws(
    () =>
      createAffectedMatchViewProjection({
        authoritativeStateVersion: -1,
        availableActionsChanged: true,
        chainStateChanged: false,
        feedbackOutcomeId: 'feedback-1',
        historyChanged: false,
        timerStateChanged: false,
        turnStateChanged: false
      }),
    /authoritativeStateVersion/
  );

  assert.throws(
    () =>
      createAffectedMatchViewProjection({
        authoritativeStateVersion: 1,
        availableActionsChanged: false,
        chainStateChanged: false,
        feedbackOutcomeId: 'feedback-1',
        historyChanged: false,
        timerStateChanged: false,
        turnStateChanged: false
      }),
    /At least one/
  );

  assert.throws(
    () =>
      createFallbackRecoveryRecord({
        failureReason: 'broken_payload',
        fallbackNoticeText: 'notice',
        fallbackRecoveryId: 'fallback-1',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        refreshStatus: 'pending',
        stalePresentationCleared: false
      }),
    /failureReason/
  );

  assert.throws(
    () =>
      createFallbackRecoveryRecord({
        failureReason: 'malformed_payload',
        fallbackNoticeText: 'notice',
        fallbackRecoveryId: 'fallback-1',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        refreshStatus: 'unknown',
        stalePresentationCleared: false
      }),
    /refreshStatus/
  );

  assert.throws(
    () =>
      createFallbackRecoveryRecord({
        failureReason: 'malformed_payload',
        fallbackNoticeText: 'notice',
        fallbackRecoveryId: 'fallback-1',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        reconciledStateVersion: 1,
        refreshStatus: 'reconciled',
        stalePresentationCleared: false
      }),
    /stalePresentationCleared/
  );

  assert.throws(
    () =>
      createFallbackRecoveryRecord({
        failureReason: 'malformed_payload',
        fallbackNoticeText: 'notice',
        fallbackRecoveryId: 'fallback-1',
        feedbackOutcomeId: 'feedback-1',
        recipientParticipantId: 'participant-1',
        refreshStatus: 'reconciled',
        stalePresentationCleared: true
      }),
    /reconciledStateVersion/
  );

  assert.throws(
    () =>
      createReconnectFeedbackSummary({
        authoritativeStateVersion: -1,
        feedbackOutcomeId: 'feedback-1',
        historyEntryId: 'history-1',
        outcomeType: 'full_effect',
        participantId: 'participant-1',
        powerupId: 'powerup-1',
        publishedAt: '2026-03-28T20:00:00.000Z',
        reconnectSummaryId: 'reconnect-1',
        summaryMessage: 'summary'
      }),
    /authoritativeStateVersion/
  );

  const validRecord = createFeedbackDeliveryRecord({
    deliveredAt: '2026-03-28T20:00:00.000Z',
    deliveryMode: 'live_state_only',
    deliveryRecordId: 'delivery-1',
    deliveryStatus: 'delivered',
    feedbackOutcomeId: 'feedback-1',
    recipientParticipantId: 'participant-1',
    recipientRoleInOutcome: 'state_only_participant'
  });
  assert.equal(validRecord.deliveryStatus, 'delivered');
});

test('UC-15 realtime gateway publishes, logs, and clears match-scoped events', () => {
  const gateway = createMatchPowerupFeedbackGateway();
  const received = [];
  const unsubscribe = gateway.subscribeMatchUpdates('match-1', (event) => {
    received.push(event);
  });

  gateway.publishPowerupFeedback({
    matchId: 'match-1',
    sample: 'feedback'
  });
  gateway.publishReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-1',
    summary: {}
  });
  gateway.publishFallbackRecovery({
    correctedSummaryMessage: 'summary',
    fallbackNoticeText: 'notice',
    feedbackOutcomeId: 'feedback-1',
    matchId: 'match-1',
    participantId: 'participant-1',
    reconciledStateVersion: 1
  });

  assert.equal(received.length, 3);
  assert.equal(gateway.getEventLog('match-1').length, 3);
  unsubscribe();

  gateway.clearMatch('match-1');
  assert.deepEqual(gateway.getEventLog('match-1'), []);
});

test('UC-15 audience, reconnect-sync, fallback-recovery, and feedback orchestration services cover integration branches', () => {
  const clock = createFixedClock('2026-03-28T20:00:00.000Z');
  const gateway = createMatchPowerupFeedbackGateway();
  const audienceService = createPowerupFeedbackAudienceService();
  const historyService = createPowerupHistoryService({ clock });
  const reconnectSyncService = createPowerupReconnectSyncService({
    clock,
    matchPowerupFeedbackGateway: gateway
  });
  const fallbackRecoveryService = createPowerupFallbackRecoveryService({
    clock,
    matchPowerupFeedbackGateway: gateway
  });
  const feedbackService = createPowerupFeedbackService({
    clock,
    matchPowerupFeedbackGateway: gateway,
    powerupFallbackRecoveryService: fallbackRecoveryService,
    powerupFeedbackAudienceService: audienceService,
    powerupHistoryService: historyService,
    powerupReconnectSyncService: reconnectSyncService
  });

  feedbackService.seedMatch({
    matchId: 'match-1',
    participants: ['participant-1', 'participant-2', 'participant-3'],
    state: {
      board: 'active'
    },
    stateVersion: 0
  });

  const recorded = feedbackService.recordSuccessfulOutcome({
    activationRequestId: 'activation-1',
    affectedParticipantIds: ['participant-1', 'participant-2'],
    authoritativeStateVersion: 1,
    directlyAffectedParticipantIds: ['participant-2'],
    effectSummary: 'Turn lock applied to participant-2.',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-1',
    participantConnectionStates: {
      'participant-1': 'temporarily_disconnected',
      'participant-2': 'connected',
      'participant-3': 'connected'
    },
    participants: ['participant-1', 'participant-2', 'participant-3'],
    partialEffect: {
      appliedEffects: ['Primary lock applied.'],
      constraintReason: 'existing_guard',
      unappliedEffects: ['Secondary lock skipped.']
    },
    powerupDisplayName: 'Target Lock',
    powerupId: 'powerup-target-lock',
    stateSnapshot: {
      board: 'active',
      lockTarget: 'participant-2'
    }
  });

  assert.equal(recorded.outcome.outcomeType, 'partial_effect');
  assert.equal(recorded.deliveryRecords.length, 3);

  const eventLog = gateway.getEventLog('match-1');
  const liveEvents = eventLog.filter((event) => event.eventType === 'powerup_feedback');
  assert.equal(liveEvents.length, 2);

  clock.advanceMs(500);
  feedbackService.recordSuccessfulOutcome({
    activationRequestId: 'activation-2',
    affectedParticipantIds: ['participant-1', 'participant-3'],
    authoritativeStateVersion: 1,
    directlyAffectedParticipantIds: ['participant-3'],
    effectSummary: 'Speed boost applied to participant-3.',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-1',
    participantConnectionStates: {
      'participant-1': 'connected',
      'participant-2': 'connected',
      'participant-3': 'connected'
    },
    participants: ['participant-1', 'participant-2', 'participant-3'],
    powerupDisplayName: 'Speed Boost',
    powerupId: 'powerup-speed-boost',
    stateSnapshot: {
      board: 'active',
      speedTarget: 'participant-3'
    }
  });

  const historyEntries = feedbackService.getHistory({ matchId: 'match-1' });
  assert.equal(historyEntries.length, 2);
  assert.equal(
    historyEntries[0].recordedAt <= historyEntries[1].recordedAt,
    true
  );

  clock.advanceMs(1000);
  const reconnect = feedbackService.getReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-1',
    stateSnapshot: {
      board: 'active',
      lockTarget: 'participant-2'
    },
    stateVersion: 1
  });

  assert.equal(reconnect.summaries.length, 1);
  assert.equal(reconnect.summaries[0].outcomeType, 'partial_effect');

  const recovered = feedbackService.recoverFeedback({
    failureReason: 'malformed_payload',
    feedbackOutcomeId: reconnect.summaries[0].feedbackOutcomeId,
    matchId: 'match-1',
    participantId: 'participant-1',
    stateSnapshot: {
      board: 'active',
      lockTarget: 'participant-2'
    },
    stateVersion: 1
  });

  assert.equal(recovered.outcomeType, 'fallback_recovered');
  assert.equal(recovered.refreshStatus, 'reconciled');

  const reusedRecovery = feedbackService.recoverFeedback({
    failureReason: 'malformed_payload',
    feedbackOutcomeId: reconnect.summaries[0].feedbackOutcomeId,
    matchId: 'match-1',
    participantId: 'participant-1',
    stateSnapshot: {
      board: 'active',
      lockTarget: 'participant-2'
    },
    stateVersion: 1
  });

  assert.equal(reusedRecovery.feedbackOutcomeId, recovered.feedbackOutcomeId);

  const missingOutcomeRecovery = feedbackService.recoverFeedback({
    failureReason: 'malformed_payload',
    feedbackOutcomeId: 'feedback-missing',
    matchId: 'match-1',
    participantId: 'participant-1'
  });
  assert.equal(missingOutcomeRecovery, null);

  const missingMatchHistory = feedbackService.getHistory({ matchId: 'match-missing' });
  assert.deepEqual(missingMatchHistory, []);
  const missingSnapshot = feedbackService.getDebugSnapshot({ matchId: 'match-missing' });
  assert.equal(missingSnapshot, null);
  assert.equal(
    feedbackService.hasMatchParticipant({
      matchId: 'match-1',
      participantId: 'participant-2'
    }),
    true
  );
  assert.equal(
    feedbackService.hasMatchParticipant({
      matchId: 'match-1',
      participantId: 'participant-missing'
    }),
    false
  );

  const audience = audienceService.resolveAudience({
    directlyAffectedParticipantIds: ['participant-2', 'participant-1', 'participant-unknown'],
    initiatingParticipantId: 'participant-1',
    participants: ['participant-1', 'participant-2', 'participant-3']
  });
  assert.deepEqual(audience.explicitRecipientIds, ['participant-1', 'participant-2']);
  assert.deepEqual(audience.stateOnlyRecipientIds, ['participant-3']);

  const sortedHistory = historyService.sortEntries([
    {
      feedbackOutcomeId: 'feedback-b',
      historyEntryId: 'history-b',
      historySummary: 'b',
      initiatingParticipantId: 'participant-1',
      matchId: 'match-1',
      outcomeType: 'full_effect',
      powerupId: 'powerup-b',
      recordedAt: '2026-03-28T20:00:03.000Z'
    },
    {
      feedbackOutcomeId: 'feedback-a',
      historyEntryId: 'history-a',
      historySummary: 'a',
      initiatingParticipantId: 'participant-1',
      matchId: 'match-1',
      outcomeType: 'full_effect',
      powerupId: 'powerup-a',
      recordedAt: '2026-03-28T20:00:03.000Z'
    }
  ]);
  assert.equal(sortedHistory[0].historyEntryId, 'history-a');
});

test('UC-15 reconnect sync skips irrelevant records and still emits sorted summaries', () => {
  const clock = createFixedClock('2026-03-28T20:00:00.000Z');
  const gateway = createMatchPowerupFeedbackGateway();
  const reconnectSyncService = createPowerupReconnectSyncService({
    clock,
    matchPowerupFeedbackGateway: gateway
  });

  const summaries = reconnectSyncService.createSummaries({
    deliveryRecords: [
      createFeedbackDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-other-participant',
        deliveryStatus: 'missed_due_to_disconnect',
        feedbackOutcomeId: 'feedback-other-participant',
        recipientParticipantId: 'participant-2',
        recipientRoleInOutcome: 'initiating_player'
      }),
      createFeedbackDeliveryRecord({
        deliveredAt: '2026-03-28T20:00:00.000Z',
        deliveryMode: 'live_state_only',
        deliveryRecordId: 'delivery-state',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-state',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'state_only_participant'
      }),
      createFeedbackDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-missing-outcome',
        deliveryStatus: 'missed_due_to_disconnect',
        feedbackOutcomeId: 'feedback-missing-outcome',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      }),
      createFeedbackDeliveryRecord({
        deliveredAt: '2026-03-28T20:00:00.000Z',
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-already-delivered',
        deliveryStatus: 'delivered',
        feedbackOutcomeId: 'feedback-already-delivered',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      }),
      createFeedbackDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-missing-history',
        deliveryStatus: 'missed_due_to_disconnect',
        feedbackOutcomeId: 'feedback-missing-history',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      }),
      createFeedbackDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_explicit_message',
        deliveryRecordId: 'delivery-valid',
        deliveryStatus: 'missed_due_to_disconnect',
        feedbackOutcomeId: 'feedback-valid',
        recipientParticipantId: 'participant-1',
        recipientRoleInOutcome: 'initiating_player'
      })
    ],
    historyEntriesByOutcomeId: new Map([
      [
        'feedback-valid',
        {
          historyEntryId: 'history-valid'
        }
      ]
    ]),
    matchId: 'match-1',
    outcomesById: new Map([
      [
        'feedback-valid',
        {
          authoritativeStateVersion: 2,
          effectSummary: 'summary',
          feedbackOutcomeId: 'feedback-valid',
          headlineMessage: 'headline',
          outcomeType: 'full_effect',
          powerupId: 'powerup-1'
        }
      ],
      [
        'feedback-missing-history',
        {
          authoritativeStateVersion: 1,
          effectSummary: 'summary',
          feedbackOutcomeId: 'feedback-missing-history',
          headlineMessage: 'headline',
          outcomeType: 'full_effect',
          powerupId: 'powerup-1'
        }
      ]
    ]),
    participantId: 'participant-1'
  });

  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].feedbackOutcomeId, 'feedback-valid');
  const eventLog = gateway.getEventLog('match-1');
  assert.equal(eventLog.length, 1);
  assert.equal(eventLog[0].eventType, 'powerup_feedback_reconnect_summary');
});

test('UC-15 feedback runtime keeps default state version for invalid seeds and ignores older snapshots', () => {
  const feedbackService = createPowerupFeedbackService({
    clock: createFixedClock('2026-03-28T20:00:00.000Z'),
    matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway(),
    powerupFallbackRecoveryService: createPowerupFallbackRecoveryService({
      clock: createFixedClock('2026-03-28T20:00:00.000Z')
    }),
    powerupFeedbackAudienceService: createPowerupFeedbackAudienceService(),
    powerupHistoryService: createPowerupHistoryService({
      clock: createFixedClock('2026-03-28T20:00:00.000Z')
    }),
    powerupReconnectSyncService: createPowerupReconnectSyncService({
      clock: createFixedClock('2026-03-28T20:00:00.000Z'),
      matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway()
    })
  });

  feedbackService.seedMatch({
    matchId: 'match-runtime-defaults',
    participants: ['participant-1'],
    state: {
      board: 'seeded'
    },
    stateVersion: Number.NaN
  });
  feedbackService.seedMatch({
    matchId: 'match-runtime-defaults',
    participants: ['participant-2'],
    state: {
      board: 'older-should-not-replace'
    },
    stateVersion: -1
  });

  const snapshot = feedbackService.getDebugSnapshot({
    matchId: 'match-runtime-defaults'
  });
  assert.equal(snapshot.lastStateVersion, 0);
  assert.equal(snapshot.lastStateSnapshot.board, 'seeded');
  assert.deepEqual(snapshot.participants.sort(), ['participant-1', 'participant-2']);
});
