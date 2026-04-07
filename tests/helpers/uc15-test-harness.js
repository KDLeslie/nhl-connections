/* Purpose: Seed reusable UC-15 powerup-feedback runtime state for contract, integration, and acceptance tests. */

import { seedGuestSession, seedRegisteredAccount, seedSession } from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createFakeClock, createTestApp } from '../../backend/tests/helpers/test-app.js';

function toRegisteredHeaders(sessionId, participantId = null) {
  const headers = {
    'x-session-id': sessionId
  };

  if (participantId) {
    headers['x-match-participant-id'] = participantId;
  }

  return headers;
}

function toGuestHeaders(guestSessionId, participantId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-match-participant-id': participantId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Create one deterministic UC-15 harness with initiator, directly affected, and state-only participants.
 * @param {{ now?: string }} options
 */
export async function createUc15Harness({
  now = '2026-03-28T20:00:00.000Z'
} = {}) {
  const clock = createFakeClock(now);
  const { app, context } = createTestApp({
    now: () => clock.now()
  });
  const server = await startTestServer(app);

  const initiatorAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc15-initiator',
    suffix: 'uc15-initiator',
    username: 'uc15_initiator'
  });
  const stateOnlyAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc15-state-only',
    suffix: 'uc15-state-only',
    username: 'uc15_state_only'
  });
  const nonParticipantAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc15-outsider',
    suffix: 'uc15-outsider',
    username: 'uc15_outsider'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc15-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc15-admin',
    username: 'uc15_admin'
  });

  const initiatorSession = seedSession(context, {
    accountId: initiatorAccount.accountId,
    sessionId: 'session-uc15-initiator'
  });
  const stateOnlySession = seedSession(context, {
    accountId: stateOnlyAccount.accountId,
    sessionId: 'session-uc15-state-only'
  });
  const outsiderSession = seedSession(context, {
    accountId: nonParticipantAccount.accountId,
    sessionId: 'session-uc15-outsider'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc15-admin'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc15-affected'
  });

  const matchId = 'match-uc15';
  const initiatorParticipantId = `account:${initiatorAccount.accountId}`;
  const stateOnlyParticipantId = `account:${stateOnlyAccount.accountId}`;
  const affectedParticipantId = `guest:${guestSession.guestSessionId}`;

  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: initiatorParticipantId,
    matchId,
    matchStateAllowsPowerups: true,
    participants: [initiatorParticipantId, affectedParticipantId, stateOnlyParticipantId],
    powerupsByParticipant: {
      [initiatorParticipantId]: [
        {
          conflictGroup: null,
          customTimingWindowOpen: false,
          displayName: 'Momentum Boost',
          effectSummary: 'Momentum increased for the initiating player.',
          powerupId: 'powerup-momentum',
          remainingUses: 3,
          requiresGraphValidation: false,
          requiresTarget: false,
          timingWindowType: 'default_active_turn',
          validTargetParticipantIds: null
        },
        {
          conflictGroup: null,
          customTimingWindowOpen: false,
          displayName: 'Target Lock',
          effectSummary: 'The targeted participant is locked for the next turn.',
          powerupId: 'powerup-target-lock',
          remainingUses: 2,
          requiresGraphValidation: false,
          requiresTarget: true,
          timingWindowType: 'default_active_turn',
          validTargetParticipantIds: [affectedParticipantId]
        }
      ],
      [affectedParticipantId]: [
        {
          conflictGroup: null,
          customTimingWindowOpen: false,
          displayName: 'Guest Shield',
          effectSummary: 'The guest participant receives shielding.',
          powerupId: 'powerup-guest-shield',
          remainingUses: 1,
          requiresGraphValidation: false,
          requiresTarget: false,
          timingWindowType: 'default_active_turn',
          validTargetParticipantIds: null
        }
      ],
      [stateOnlyParticipantId]: []
    },
    state: {
      boardState: 'in_progress',
      lastPowerupActivation: null
    },
    stateVersion: 0,
    turnTimerRemainingMs: 45000
  });

  return {
    app,
    clock,
    close: async () => server.close(),
    context,
    headers: {
      adminReview: {
        'x-feedback-review-mode': 'admin',
        'x-session-id': adminSession.sessionId
      },
      adminWithoutReviewMode: {
        'x-session-id': adminSession.sessionId
      },
      affectedGuest: toGuestHeaders(guestSession.guestSessionId, affectedParticipantId),
      initiator: toRegisteredHeaders(initiatorSession.sessionId, initiatorParticipantId),
      outsider: toRegisteredHeaders(outsiderSession.sessionId),
      stateOnly: toRegisteredHeaders(stateOnlySession.sessionId, stateOnlyParticipantId)
    },
    ids: {
      affectedParticipantId,
      initiatorParticipantId,
      matchId,
      stateOnlyParticipantId
    },
    control: {
      advanceMilliseconds(milliseconds) {
        clock.advanceByMilliseconds(milliseconds);
      },
      getFeedbackEvents() {
        return context.matchPowerup.realtime.matchPowerupFeedbackGateway.getEventLog(matchId);
      },
      getFeedbackSnapshot() {
        return context.matchPowerup.services.powerupFeedbackService.getDebugSnapshot({
          matchId
        });
      },
      markInitiatorConnected() {
        return context.matchPowerup.services.matchPowerupActivationService.markParticipantConnected({
          matchId,
          participantId: initiatorParticipantId,
          resyncRequired: true
        });
      },
      markInitiatorDisconnected() {
        return context.matchPowerup.services.matchPowerupActivationService.markParticipantDisconnected({
          matchId,
          participantId: initiatorParticipantId
        });
      }
    }
  };
}
