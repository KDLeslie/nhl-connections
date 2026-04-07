/* Purpose: Seed deterministic UC-13 actors, match state, and controls for powerup contract/integration/acceptance tests. */
import {
  createMatchPowerupOptionFixture,
  createUc13MatchFixture
} from '../fixtures/matchPowerupFixtures.js';
import { createFakeClock, createTestApp } from './test-app.js';
import { seedGuestSession, seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { startTestServer } from './http.js';

function toRegisteredHeaders(sessionId, participantId = null) {
  const headers = {
    'x-session-id': sessionId
  };

  if (typeof participantId === 'string' && participantId.trim().length > 0) {
    headers['x-match-participant-id'] = participantId;
  }

  return headers;
}

function toGuestHeaders(guestSessionId, participantId = null) {
  const headers = {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };

  if (typeof participantId === 'string' && participantId.trim().length > 0) {
    headers['x-match-participant-id'] = participantId;
  }

  return headers;
}

/**
 * Create one reusable UC-13 test harness.
 * @param {{
 *   now?: string,
 *   guestMatchParticipantId?: string,
 *   registeredMatchParticipantId?: string,
 *   seedPowerupRuntime?: boolean,
 *   runtimeMatchMode?: string,
 *   runtimeSelectedPowerupIdsByParticipant?: Record<string, string[]>,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createUc13Harness({
  now = '2026-03-28T18:00:00.000Z',
  guestMatchParticipantId = null,
  registeredMatchParticipantId = null,
  seedPowerupRuntime = true,
  runtimeMatchMode = 'ranked',
  runtimeSelectedPowerupIdsByParticipant = {},
  testControls = {}
} = {}) {
  const clock = createFakeClock(now);
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls
  });
  const server = await startTestServer(app);

  const registeredParticipant = await seedRegisteredAccount(context, {
    accountId: 'account-uc13-registered',
    suffix: 'uc13-registered',
    username: 'uc13_registered'
  });
  const nonParticipant = await seedRegisteredAccount(context, {
    accountId: 'account-uc13-non-participant',
    suffix: 'uc13-non-participant',
    username: 'uc13_non_participant'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc13-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc13-admin',
    username: 'uc13_admin'
  });

  const registeredSession = seedSession(context, {
    accountId: registeredParticipant.accountId,
    sessionId: 'session-uc13-registered'
  });
  const nonParticipantSession = seedSession(context, {
    accountId: nonParticipant.accountId,
    sessionId: 'session-uc13-non-participant'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc13-admin'
  });
  const inactiveSession = seedSession(context, {
    accountId: registeredParticipant.accountId,
    sessionId: 'session-uc13-inactive',
    status: 'terminated',
    terminatedAt: '2026-03-28T18:05:00.000Z',
    terminationReason: 'test_closed'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc13'
  });

  const matchId = 'match-uc13';
  const registeredParticipantId =
    registeredMatchParticipantId ?? `account:${registeredParticipant.accountId}`;
  const guestParticipantId = guestMatchParticipantId ?? `guest:${guestSession.guestSessionId}`;
  const guestDisplayName = `Guest-${guestSession.guestSessionId.slice(-6)}`;

  const fixture = createUc13MatchFixture({
    guestParticipantId,
    matchId,
    registeredParticipantId
  });
  if (seedPowerupRuntime) {
    context.matchPowerup.services.matchPowerupActivationService.seedMatch(fixture);
  }
  context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId: registeredParticipantId,
    currentPlayerId: '8478402',
    matchMode: runtimeMatchMode,
    matchId,
    participants: [
      {
        accountId: registeredParticipant.accountId,
        displayName: registeredParticipant.username,
        participantId: registeredParticipantId,
        playerLabel: registeredParticipant.username,
        selectedPowerupIds: runtimeSelectedPowerupIdsByParticipant[registeredParticipantId] ?? [],
        role: 'registered_user'
      },
      {
        displayName: guestDisplayName,
        guestSessionId: guestSession.guestSessionId,
        participantId: guestParticipantId,
        playerLabel: guestDisplayName,
        selectedPowerupIds: runtimeSelectedPowerupIdsByParticipant[guestParticipantId] ?? [],
        role: 'guest_user'
      }
    ],
    turnId: 'turn-1',
    turnSequence: 1
  });

  return {
    app,
    close: async () => server.close(),
    context,
    ids: {
      guestParticipantId,
      matchId,
      registeredParticipantId
    },
    headers: {
      admin: toRegisteredHeaders(adminSession.sessionId),
      guestParticipant: toGuestHeaders(guestSession.guestSessionId, guestParticipantId),
      inactiveRegistered: toRegisteredHeaders(inactiveSession.sessionId),
      nonParticipantSpoofRegisteredParticipant: toRegisteredHeaders(
        nonParticipantSession.sessionId,
        registeredParticipantId
      ),
      nonParticipant: toRegisteredHeaders(nonParticipantSession.sessionId),
      registeredParticipant: toRegisteredHeaders(registeredSession.sessionId, registeredParticipantId)
    },
    control: {
      addRegisteredPowerup(optionOverrides) {
        const snapshot =
          context.matchPowerup.services.matchPowerupActivationService.getDebugSnapshot({ matchId });
        const nextOptions = snapshot.powerupsByParticipant[registeredParticipantId].map((powerup) => ({
          ...powerup
        }));
        nextOptions.push(createMatchPowerupOptionFixture(optionOverrides));

        context.matchPowerup.services.matchPowerupActivationService.seedMatch({
          ...snapshot,
          matchId,
          participants: snapshot.participants,
          powerupsByParticipant: {
            [registeredParticipantId]: nextOptions,
            [guestParticipantId]: snapshot.powerupsByParticipant[guestParticipantId]
          }
        });
      },
      advanceMilliseconds(milliseconds) {
        clock.advanceByMilliseconds(milliseconds);
      },
      getGatewayEvents() {
        return context.matchPowerup.realtime.matchPowerupGateway.getEventLog(matchId);
      },
      getSnapshot() {
        return context.matchPowerup.services.matchPowerupActivationService.getDebugSnapshot({
          matchId
        });
      },
      getMatchLogEntries() {
        return context.matchPowerup.services.matchPowerupActivationService.getMatchPowerupLogEntries({
          matchId
        });
      },
      getOperatorAlerts() {
        return context.matchPowerup.services.matchPowerupActivationService.getOperatorAlerts({
          matchId
        });
      },
      getRecoveryIncidents() {
        return context.matchPowerup.services.matchPowerupActivationService.getRecoveryIncidents({
          matchId
        });
      },
      markGuestDisconnected() {
        return context.matchPowerup.services.matchPowerupActivationService.markParticipantDisconnected({
          matchId,
          participantId: guestParticipantId
        });
      },
      setApplyValidationFailure(powerupId, value = true) {
        return context.matchPowerup.services.matchPowerupActivationService.setApplyValidationFailure({
          matchId,
          powerupId,
          value
        });
      },
      setMatchStateAllowsPowerups(value) {
        return context.matchPowerup.services.matchPowerupActivationService.setMatchStateAllowsPowerups({
          matchId,
          value
        });
      },
      setPostApplyFailure(powerupId, value = true) {
        return context.matchPowerup.services.matchPowerupActivationService.setPostApplyFailure({
          matchId,
          powerupId,
          value
        });
      },
      setTurnOwner(participantId, turnTimerRemainingMs = 45000) {
        return context.matchPowerup.services.matchPowerupActivationService.setTurnState({
          currentTurnOwnerParticipantId: participantId,
          matchId,
          turnTimerRemainingMs
        });
      }
    }
  };
}
