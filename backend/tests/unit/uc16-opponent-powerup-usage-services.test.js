/* Purpose: Cover UC-16 opponent usage models, realtime gateway, and orchestration services with deterministic unit tests. */

import assert from 'node:assert/strict';
import test from 'node:test';
import { createOpponentPowerupUsageOutcome } from '../../src/models/matchPowerups/opponentPowerupUsageOutcome.js';
import { createOpponentUsageDeliveryRecord } from '../../src/models/matchPowerups/opponentUsageDeliveryRecord.js';
import { createOpponentUsagePresentationVariant } from '../../src/models/matchPowerups/opponentUsagePresentationVariant.js';
import { createOpponentUsageReviewRecord } from '../../src/models/matchPowerups/opponentUsageReviewRecord.js';
import { createReceivingMatchViewProjection } from '../../src/models/matchPowerups/receivingMatchViewProjection.js';
import { createReconnectOpponentUsageSummary } from '../../src/models/matchPowerups/reconnectOpponentUsageSummary.js';
import { createOpponentPowerupUsageGateway } from '../../src/realtime/opponentPowerupUsageGateway.js';
import { createOpponentPowerupUsageService } from '../../src/services/matchPowerups/opponentPowerupUsageService.js';
import { createOpponentUsageAudienceService } from '../../src/services/matchPowerups/opponentUsageAudienceService.js';
import { createOpponentUsagePresentationService } from '../../src/services/matchPowerups/opponentUsagePresentationService.js';
import { createOpponentUsageReconnectService } from '../../src/services/matchPowerups/opponentUsageReconnectService.js';
import { createOpponentUsageReviewService } from '../../src/services/matchPowerups/opponentUsageReviewService.js';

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

test('UC-16 models validate required branches and normalize successful records', () => {
  assert.throws(
    () =>
      createOpponentPowerupUsageOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: -1,
        createdAt: '2026-03-29T18:30:00.000Z',
        effectSummary: 'summary',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        powerupId: 'powerup-1',
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      }),
    /authoritativeStateVersion/
  );

  assert.throws(
    () =>
      createOpponentPowerupUsageOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: 1,
        createdAt: '2026-03-29T18:30:00.000Z',
        effectSummary: 'summary',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        powerupId: 'powerup-1',
        sequenceNumber: 0,
        usageOutcomeId: 'usage-1'
      }),
    /sequenceNumber/
  );

  assert.throws(
    () =>
      createOpponentPowerupUsageOutcome({
        activationRequestId: 'activation-1',
        authoritativeStateVersion: 1,
        createdAt: '2026-03-29T18:30:00.000Z',
        effectSummary: 'Remaining uses: 2',
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        powerupId: 'powerup-1',
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      }),
    /effectSummary/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        recipientParticipantId: 'participant-2',
        recipientRole: 'unknown_role',
        usageOutcomeId: 'usage-1'
      }),
    /recipientRole/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'unsupported_mode',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        recipientParticipantId: 'participant-2',
        recipientRole: 'connected_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /deliveryMode/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'bad_status',
        recipientParticipantId: 'participant-2',
        recipientRole: 'connected_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /deliveryStatus/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        recipientParticipantId: 'participant-2',
        recipientRole: 'connected_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /deliveredAt/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'reconnect_summary',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'replaced_by_summary',
        recipientParticipantId: 'participant-2',
        recipientRole: 'connected_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /recipientRole/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'reconnect_summary',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'delivered',
        recipientParticipantId: 'participant-2',
        recipientRole: 'reconnecting_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /deliveryStatus=replaced_by_summary/
  );

  assert.throws(
    () =>
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-1',
        deliveryStatus: 'replaced_by_summary',
        recipientParticipantId: 'participant-2',
        recipientRole: 'reconnecting_opponent',
        usageOutcomeId: 'usage-1'
      }),
    /deliveryMode=reconnect_summary/
  );

  assert.throws(
    () =>
      createReceivingMatchViewProjection({
        availableActionsChanged: true,
        chainStateChanged: false,
        projectedStateVersion: -1,
        timerStateChanged: false,
        turnStateChanged: false,
        usageOutcomeId: 'usage-1'
      }),
    /projectedStateVersion/
  );

  assert.throws(
    () =>
      createReceivingMatchViewProjection({
        availableActionsChanged: false,
        chainStateChanged: false,
        projectedStateVersion: 1,
        timerStateChanged: false,
        turnStateChanged: false,
        usageOutcomeId: 'usage-1'
      }),
    /At least one/
  );

  assert.throws(
    () =>
      createReconnectOpponentUsageSummary({
        authoritativeStateVersion: -1,
        initiatingParticipantId: 'participant-1',
        participantId: 'participant-2',
        powerupId: 'powerup-1',
        publishedAt: '2026-03-29T18:30:00.000Z',
        reconnectSummaryId: 'reconnect-1',
        sequenceNumber: 1,
        summaryMessage: 'summary',
        usageOutcomeId: 'usage-1'
      }),
    /authoritativeStateVersion/
  );

  assert.throws(
    () =>
      createReconnectOpponentUsageSummary({
        authoritativeStateVersion: 1,
        initiatingParticipantId: 'participant-1',
        participantId: 'participant-2',
        powerupId: 'powerup-1',
        publishedAt: '2026-03-29T18:30:00.000Z',
        reconnectSummaryId: 'reconnect-1',
        sequenceNumber: 0,
        summaryMessage: 'summary',
        usageOutcomeId: 'usage-1'
      }),
    /sequenceNumber/
  );

  assert.throws(
    () =>
      createReconnectOpponentUsageSummary({
        authoritativeStateVersion: 1,
        initiatingParticipantId: 'participant-1',
        participantId: 'participant-2',
        powerupId: 'powerup-1',
        publishedAt: '2026-03-29T18:30:00.000Z',
        reconnectSummaryId: 'reconnect-1',
        sequenceNumber: 1,
        summaryMessage: 'remaining count: 3',
        usageOutcomeId: 'usage-1'
      }),
    /summaryMessage/
  );

  assert.throws(
    () =>
      createOpponentUsageReviewRecord({
        authoritativeStateVersion: 1,
        initiatingParticipantId: 'participant-1',
        matchId: 'match-1',
        powerupId: 'powerup-1',
        recordedAt: '2026-03-29T18:30:00.000Z',
        reviewRecordId: 'review-1',
        reviewSummary: 'remaining uses 2',
        sequenceNumber: 1,
        usageOutcomeId: 'usage-1'
      }),
    /reviewSummary/
  );

  assert.throws(
    () =>
      createOpponentUsagePresentationVariant({
        effectText: 'summary',
        headlineText: 'headline',
        presentationVariantId: 'variant-1',
        recipientParticipantId: 'participant-2',
        usageOutcomeId: 'usage-1',
        variantType: 'unknown'
      }),
    /variantType/
  );

  assert.throws(
    () =>
      createOpponentUsagePresentationVariant({
        effectText: 'summary',
        headlineText: 'remaining uses: 3',
        presentationVariantId: 'variant-1',
        recipientParticipantId: 'participant-2',
        usageOutcomeId: 'usage-1',
        variantType: 'rich_notice'
      }),
    /headlineText/
  );

  assert.throws(
    () =>
      createOpponentUsagePresentationVariant({
        effectText: 'remaining uses: 3',
        headlineText: 'headline',
        presentationVariantId: 'variant-1',
        recipientParticipantId: 'participant-2',
        usageOutcomeId: 'usage-1',
        variantType: 'rich_notice'
      }),
    /effectText/
  );

  const validDelivery = createOpponentUsageDeliveryRecord({
    deliveredAt: '2026-03-29T18:30:00.000Z',
    deliveryMode: 'live_notice',
    deliveryRecordId: 'delivery-valid',
    deliveryStatus: 'delivered',
    recipientParticipantId: 'participant-2',
    recipientRole: 'connected_opponent',
    usageOutcomeId: 'usage-1'
  });
  assert.equal(validDelivery.deliveryStatus, 'delivered');
});

test('UC-16 realtime gateway publishes, logs, subscribes, and clears match-scoped events', () => {
  const gateway = createOpponentPowerupUsageGateway();
  const received = [];

  const unsubscribe = gateway.subscribeMatchUpdates('match-1', (event) => {
    received.push(event);
  });

  gateway.publishOpponentPowerupUsage({
    matchId: 'match-1',
    usageOutcomeId: 'usage-1'
  });
  gateway.publishReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-2',
    summary: {}
  });

  assert.equal(received.length, 2);
  assert.equal(gateway.getEventLog('match-1').length, 2);

  unsubscribe();
  gateway.clearMatch('match-1');
  assert.deepEqual(gateway.getEventLog('match-1'), []);
});

test('UC-16 audience, presentation, review, reconnect, and orchestration services cover success and branch paths', () => {
  const clock = createFixedClock('2026-03-29T18:30:00.000Z');
  const gateway = createOpponentPowerupUsageGateway();
  const audienceService = createOpponentUsageAudienceService();
  const presentationService = createOpponentUsagePresentationService();
  const reconnectService = createOpponentUsageReconnectService();
  const reviewService = createOpponentUsageReviewService();
  const usageService = createOpponentPowerupUsageService({
    clock,
    opponentPowerupUsageGateway: gateway,
    opponentUsageAudienceService: audienceService,
    opponentUsagePresentationService: presentationService,
    opponentUsageReconnectService: reconnectService,
    opponentUsageReviewService: reviewService
  });

  usageService.seedMatch({
    matchId: 'match-1',
    participants: ['participant-1', 'participant-2', 'participant-3'],
    state: {
      board: 'live'
    },
    stateVersion: 0
  });

  assert.equal(
    usageService.hasMatchParticipant({
      matchId: 'match-1',
      participantId: 'participant-2'
    }),
    true
  );
  assert.equal(
    usageService.hasMatchParticipant({
      matchId: 'match-1',
      participantId: 'participant-missing'
    }),
    false
  );

  assert.equal(
    usageService.setPreferredPresentationMode({
      matchId: 'match-1',
      participantId: 'participant-2',
      presentationMode: 'text_fallback'
    }),
    true
  );
  assert.equal(
    usageService.setPreferredPresentationMode({
      matchId: 'match-missing',
      participantId: 'participant-2',
      presentationMode: 'text_fallback'
    }),
    false
  );

  const recorded = usageService.recordSuccessfulOutcome({
    activationRequestId: 'activation-1',
    authoritativeStateVersion: 1,
    effectSummary: 'Target lock applied. Remaining uses: 2.',
    initiatingParticipantId: 'participant-1',
    matchId: 'match-1',
    participantConnectionStates: {
      'participant-2': 'connected',
      'participant-3': 'temporarily_disconnected'
    },
    participants: ['participant-1', 'participant-2', 'participant-3'],
    powerupDisplayName: 'Target Lock',
    powerupId: 'powerup-target-lock',
    stateSnapshot: {
      board: 'updated'
    }
  });

  assert.equal(recorded.deliveryRecords.length, 2);
  assert.equal(recorded.reviewRecord.sequenceNumber, 1);
  assert.doesNotMatch(recorded.outcome.effectSummary, /remaining\s+\w*\s*\d+/i);

  const eventLog = gateway.getEventLog('match-1');
  const liveEvents = eventLog.filter((event) => event.eventType === 'opponent_powerup_usage');
  assert.equal(liveEvents.length, 1);
  assert.equal(liveEvents[0].payload.recipientParticipantId, 'participant-2');
  assert.equal(liveEvents[0].payload.presentationMode, 'text_fallback');

  const reconnect = usageService.getReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-3',
    stateSnapshot: {
      board: 'updated'
    },
    stateVersion: 1
  });

  assert.equal(reconnect.summaries.length, 1);

  const secondReconnect = usageService.getReconnectSummary({
    matchId: 'match-1',
    participantId: 'participant-3',
    stateSnapshot: {
      board: 'updated'
    },
    stateVersion: 1
  });
  assert.equal(secondReconnect.summaries.length, 0);

  const reviewRecords = usageService.getReviewRecords({ matchId: 'match-1' });
  assert.equal(reviewRecords.length, 1);

  assert.deepEqual(usageService.getReviewRecords({ matchId: 'match-missing' }), []);
  assert.equal(usageService.getDebugSnapshot({ matchId: 'match-missing' }), null);

  const snapshot = usageService.getDebugSnapshot({ matchId: 'match-1' });
  assert.equal(snapshot.outcomes.length, 1);
  assert.equal(snapshot.reviewRecords.length, 1);

  const audience = audienceService.resolveLiveRecipients({
    initiatingParticipantId: 'participant-1',
    participants: ['participant-1', 'participant-2', 'participant-2', 'participant-3']
  });
  assert.deepEqual(audience.sort(), ['participant-2', 'participant-3']);

  assert.equal(
    presentationService.resolvePresentationMode({
      preferredMode: 'text_fallback'
    }),
    'text_fallback'
  );
  assert.equal(
    presentationService.resolvePresentationMode({
      preferredMode: null
    }),
    'rich_notice'
  );
  assert.equal(
    presentationService.sanitizeText('remaining uses: 5'),
    'remaining uses hidden'
  );

  const sortedReviewRecords = reviewService.sortRecords([
    {
      recordedAt: '2026-03-29T18:30:02.000Z',
      sequenceNumber: 2
    },
    {
      recordedAt: '2026-03-29T18:30:01.000Z',
      sequenceNumber: 2
    },
    {
      recordedAt: '2026-03-29T18:30:00.000Z',
      sequenceNumber: 1
    }
  ]);
  assert.deepEqual(
    sortedReviewRecords.map((record) => record.recordedAt),
    [
      '2026-03-29T18:30:00.000Z',
      '2026-03-29T18:30:01.000Z',
      '2026-03-29T18:30:02.000Z'
    ]
  );
});

test('UC-16 reconnect service skips irrelevant delivery records while preserving sorted summaries', () => {
  const reconnectService = createOpponentUsageReconnectService();

  const summaries = reconnectService.createSummaries({
    deliveryRecords: [
      createOpponentUsageDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-other-participant',
        deliveryStatus: 'missed_due_to_disconnect',
        recipientParticipantId: 'participant-2',
        recipientRole: 'reconnecting_opponent',
        usageOutcomeId: 'usage-other'
      }),
      createOpponentUsageDeliveryRecord({
        deliveredAt: '2026-03-29T18:30:00.000Z',
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-already-delivered',
        deliveryStatus: 'delivered',
        recipientParticipantId: 'participant-1',
        recipientRole: 'connected_opponent',
        usageOutcomeId: 'usage-delivered'
      }),
      createOpponentUsageDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-missing-outcome',
        deliveryStatus: 'missed_due_to_disconnect',
        recipientParticipantId: 'participant-1',
        recipientRole: 'reconnecting_opponent',
        usageOutcomeId: 'usage-missing'
      }),
      createOpponentUsageDeliveryRecord({
        deliveredAt: null,
        deliveryMode: 'live_notice',
        deliveryRecordId: 'delivery-valid',
        deliveryStatus: 'missed_due_to_disconnect',
        recipientParticipantId: 'participant-1',
        recipientRole: 'reconnecting_opponent',
        usageOutcomeId: 'usage-valid'
      })
    ],
    outcomesById: new Map([
      [
        'usage-valid',
        {
          authoritativeStateVersion: 3,
          effectSummary: 'summary',
          initiatingParticipantId: 'participant-9',
          powerupId: 'powerup-9',
          sequenceNumber: 2,
          usageOutcomeId: 'usage-valid'
        }
      ]
    ]),
    participantId: 'participant-1',
    publishedAt: '2026-03-29T18:30:05.000Z'
  });

  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].usageOutcomeId, 'usage-valid');
  assert.equal(summaries[0].sequenceNumber, 2);
});
