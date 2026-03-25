/* Purpose: Seed deterministic UC-41 matchmaking sessions, admin access, and runtime controls for contract and integration tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from './auth-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create an isolated test harness for UC-41 matchmaking coverage.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createMatchmakingHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-25T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);

  const registeredAccount = await seedRegisteredAccount(context, {
    suffix: 'matchmaking-player'
  });
  const registeredSession = seedSession(context, {
    accountId: registeredAccount.accountId,
    sessionId: 'session-matchmaking-player'
  });

  const opponentAccount = await seedRegisteredAccount(context, {
    suffix: 'matchmaking-opponent'
  });
  const opponentSession = seedSession(context, {
    accountId: opponentAccount.accountId,
    sessionId: 'session-matchmaking-opponent'
  });

  const adminAccount = await seedRegisteredAccount(context, {
    role: 'admin',
    suffix: 'matchmaking-admin'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-matchmaking-admin'
  });

  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-matchmaking-player'
  });

  return {
    app,
    clock,
    context,
    adminHeaders: {
      'x-session-id': adminSession.sessionId
    },
    guestHeaders: {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': 'guest_user'
    },
    opponentHeaders: {
      'x-session-id': opponentSession.sessionId
    },
    registeredHeaders: {
      'x-session-id': registeredSession.sessionId
    },
    async close() {
      await server.close();
    },
    async seedRegisteredPlayer(suffix, role = 'registered_user') {
      const account = await seedRegisteredAccount(context, {
        role,
        suffix
      });
      const session = seedSession(context, {
        accountId: account.accountId,
        role,
        sessionId: `session-${suffix}`
      });
      return {
        account,
        headers: {
          'x-session-id': session.sessionId
        },
        session
      };
    },
    server
  };
}
