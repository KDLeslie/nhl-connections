/* Purpose: Seed deterministic UC-28 ranked matchmaking players, sessions, and queue controls for tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createFakeClock, createTestApp } from '../../backend/tests/helpers/test-app.js';

function registeredHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

function asPlayerId(accountId) {
  return `account:${accountId}`;
}

/**
 * Create the reusable UC-28 harness with registered, provisional, guest, and admin sessions.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createUc28Harness({
  now = '2026-03-17T12:00:00.000Z',
  testControls = {}
} = {}) {
  const clock = createFakeClock(now);
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls
  });
  const server = await startTestServer(app);

  const requester = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-requester',
    eloRating: 1400,
    suffix: 'uc28-requester',
    username: 'uc28_requester'
  });
  const candidateHighConnection = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-high-connection',
    eloRating: 1450,
    suffix: 'uc28-high-connection',
    username: 'uc28_high_connection'
  });
  const candidateLowConnection = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-low-connection',
    eloRating: 1390,
    suffix: 'uc28-low-connection',
    username: 'uc28_low_connection'
  });
  const provisionalPlayer = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-provisional',
    eloRating: 1330,
    suffix: 'uc28-provisional',
    username: 'uc28_provisional'
  });
  const establishedFallback = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-established-fallback',
    eloRating: 1325,
    suffix: 'uc28-established-fallback',
    username: 'uc28_established_fallback'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc28-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc28-admin',
    username: 'uc28_admin'
  });

  const requesterSession = seedSession(context, {
    accountId: requester.accountId,
    sessionId: 'session-uc28-requester'
  });
  const highConnectionSession = seedSession(context, {
    accountId: candidateHighConnection.accountId,
    sessionId: 'session-uc28-high-connection'
  });
  const lowConnectionSession = seedSession(context, {
    accountId: candidateLowConnection.accountId,
    sessionId: 'session-uc28-low-connection'
  });
  const provisionalSession = seedSession(context, {
    accountId: provisionalPlayer.accountId,
    sessionId: 'session-uc28-provisional'
  });
  const establishedFallbackSession = seedSession(context, {
    accountId: establishedFallback.accountId,
    sessionId: 'session-uc28-established-fallback'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc28-admin'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc28'
  });

  return {
    accounts: {
      admin: adminAccount,
      candidateHighConnection,
      candidateLowConnection,
      establishedFallback,
      provisionalPlayer,
      requester
    },
    app,
    close: async () => server.close(),
    context,
    control: {
      advanceSeconds(seconds) {
        clock.advanceByMilliseconds(seconds * 1000);
      },
      setConnectionQuality({ leftAccountId, quality, rightAccountId }) {
        context.rankedMatchmaking.services.rankedMatchmakingQueueService.setConnectionQuality({
          leftPlayerId: asPlayerId(leftAccountId),
          quality,
          rightPlayerId: asPlayerId(rightAccountId)
        });
      }
    },
    headers: {
      admin: registeredHeaders(adminSession.sessionId),
      candidateHighConnection: registeredHeaders(highConnectionSession.sessionId),
      candidateLowConnection: registeredHeaders(lowConnectionSession.sessionId),
      establishedFallback: registeredHeaders(establishedFallbackSession.sessionId),
      guest: guestHeaders(guestSession.guestSessionId),
      provisionalPlayer: registeredHeaders(provisionalSession.sessionId),
      requester: registeredHeaders(requesterSession.sessionId)
    }
  };
}
