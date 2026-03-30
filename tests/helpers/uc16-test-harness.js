/* Purpose: Seed reusable UC-16 opponent-usage runtime state for contract, integration, and acceptance tests. */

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
 * Create one deterministic UC-16 harness with initiator and multiple opponent recipients.
 * @param {{ now?: string }} options
 */
export async function createUc16Harness({
  now = '2026-03-29T18:30:00.000Z'
} = {}) {
  const clock = createFakeClock(now);
  const { app, context } = createTestApp({
    now: () => clock.now()
  });
  const server = await startTestServer(app);

  const initiatorAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc16-initiator',
    suffix: 'uc16-initiator',
    username: 'uc16_initiator'
  });
  const registeredOpponentAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc16-opponent-registered',
    suffix: 'uc16-opponent-registered',
    username: 'uc16_opponent_registered'
  });
  const outsiderAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc16-outsider',
    suffix: 'uc16-outsider',
    username: 'uc16_outsider'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc16-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc16-admin',
    username: 'uc16_admin'
  });

  const initiatorSession = seedSession(context, {
    accountId: initiatorAccount.accountId,
    sessionId: 'session-uc16-initiator'
  });
  const registeredOpponentSession = seedSession(context, {
    accountId: registeredOpponentAccount.accountId,
    sessionId: 'session-uc16-opponent-registered'
  });
  const outsiderSession = seedSession(context, {
    accountId: outsiderAccount.accountId,
    sessionId: 'session-uc16-outsider'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc16-admin'
  });
  const guestOpponentSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc16-opponent'
  });

  const matchId = 'match-uc16';
  const initiatorParticipantId = `account:${initiatorAccount.accountId}`;
  const registeredOpponentParticipantId = `account:${registeredOpponentAccount.accountId}`;
  const guestOpponentParticipantId = `guest:${guestOpponentSession.guestSessionId}`;

  context.matchPowerup.services.matchPowerupActivationService.seedMatch({
    currentTurnOwnerParticipantId: initiatorParticipantId,
    matchId,
    matchStateAllowsPowerups: true,
    participants: [
      initiatorParticipantId,
      guestOpponentParticipantId,
      registeredOpponentParticipantId
    ],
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
          validTargetParticipantIds: [guestOpponentParticipantId, registeredOpponentParticipantId]
        }
      ],
      [guestOpponentParticipantId]: [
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
      [registeredOpponentParticipantId]: []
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
        'x-opponent-usage-review-mode': 'admin',
        'x-session-id': adminSession.sessionId
      },
      adminWithoutReviewMode: {
        'x-session-id': adminSession.sessionId
      },
      guestOpponent: toGuestHeaders(guestOpponentSession.guestSessionId, guestOpponentParticipantId),
      initiator: toRegisteredHeaders(initiatorSession.sessionId, initiatorParticipantId),
      outsider: toRegisteredHeaders(outsiderSession.sessionId),
      registeredOpponent: toRegisteredHeaders(
        registeredOpponentSession.sessionId,
        registeredOpponentParticipantId
      )
    },
    ids: {
      guestOpponentParticipantId,
      initiatorParticipantId,
      matchId,
      registeredOpponentParticipantId
    },
    control: {
      advanceMilliseconds(milliseconds) {
        clock.advanceByMilliseconds(milliseconds);
      },
      getOpponentUsageEvents() {
        return context.matchPowerup.realtime.opponentPowerupUsageGateway.getEventLog(matchId);
      },
      getOpponentUsageSnapshot() {
        return context.matchPowerup.services.opponentPowerupUsageService.getDebugSnapshot({
          matchId
        });
      },
      markParticipantConnected(participantId) {
        return context.matchPowerup.services.matchPowerupActivationService.markParticipantConnected({
          matchId,
          participantId,
          resyncRequired: true
        });
      },
      markParticipantDisconnected(participantId) {
        return context.matchPowerup.services.matchPowerupActivationService.markParticipantDisconnected({
          matchId,
          participantId
        });
      },
      setPresentationMode(participantId, presentationMode) {
        return context.matchPowerup.services.opponentPowerupUsageService.setPreferredPresentationMode({
          matchId,
          participantId,
          presentationMode
        });
      }
    }
  };
}
