/* Purpose: Seed deterministic registered-player state and helpers for UC-17 private-lobby tests. */
import { seedRegisteredAccount, seedSession } from './auth-fixtures.js';
import { startTestServer } from './http.js';
import { createFakeClock, createTestApp } from './test-app.js';

/**
 * Create an isolated test harness for private-lobby contract and integration coverage.
 * @param {{
 *   now?: string,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createPrivateLobbyHarness(options = {}) {
  const clock = createFakeClock(options.now ?? '2026-03-15T18:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: options.testControls
  });
  const server = await startTestServer(app);
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'private-lobby-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'session-private-lobby-host'
  });

  return {
    app,
    clock,
    context,
    hostAccount,
    hostHeaders: {
      'x-session-id': hostSession.sessionId
    },
    hostSession,
    async close() {
      await server.close();
    },
    server
  };
}
