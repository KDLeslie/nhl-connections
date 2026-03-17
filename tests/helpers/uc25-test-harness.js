/* Purpose: Seed reusable UC-25 account/session fixtures for contract and integration tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';

/**
 * Build registered-session request headers for UC-25 tests.
 * @param {string} sessionId
 */
export function registeredCompetitiveRatingHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

/**
 * Build guest-session request headers for UC-25 tests.
 * @param {string} guestSessionId
 */
export function guestCompetitiveRatingHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Create a reusable UC-25 harness with one registered and one guest session.
 * @param {{
 *   testControls?: Record<string, unknown>,
 *   withExistingRating?: boolean
 * }} options
 */
export async function createUc25Harness({
  testControls = {},
  withExistingRating = false
} = {}) {
  const { app, context } = createTestApp({ testControls });
  const server = await startTestServer(app);
  const suffix = withExistingRating ? 'uc25-existing' : 'uc25-new';

  const registeredAccount = await seedRegisteredAccount(context, {
    createProfile: withExistingRating,
    suffix
  });
  const registeredSession = seedSession(context, {
    accountId: registeredAccount.accountId,
    sessionId: `session-${suffix}`
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc25'
  });

  return {
    app,
    close: async () => server.close(),
    context,
    guestHeaders: guestCompetitiveRatingHeaders(guestSession.guestSessionId),
    guestSession,
    registeredAccount,
    registeredHeaders: registeredCompetitiveRatingHeaders(registeredSession.sessionId),
    registeredSession
  };
}
