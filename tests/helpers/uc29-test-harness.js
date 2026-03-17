/* Purpose: Seed reusable UC-29 leaderboard fixtures for contract and integration tests. */
import {
  seedGuestSession,
  seedRegisteredAccount,
  seedSession
} from '../../backend/tests/helpers/auth-fixtures.js';
import { startTestServer } from '../../backend/tests/helpers/http.js';
import { createTestApp } from '../../backend/tests/helpers/test-app.js';

const DEFAULT_LEADERBOARD_ROWS = Object.freeze([
  {
    accountId: 'account-uc29-alfa',
    eloRating: 1602,
    initializedAt: '2026-01-12T00:00:00.000Z',
    lossCount: 2,
    playerName: 'alfa',
    winCount: 12
  },
  {
    accountId: 'account-uc29-bravo',
    eloRating: 1544,
    initializedAt: '2026-02-15T00:00:00.000Z',
    lossCount: 4,
    playerName: 'bravo',
    winCount: 9
  },
  {
    accountId: 'account-uc29-charlie',
    eloRating: 1498,
    initializedAt: '2026-03-10T00:00:00.000Z',
    lossCount: 5,
    playerName: 'charlie',
    winCount: 8
  },
  {
    accountId: 'account-uc29-delta',
    eloRating: 1461,
    initializedAt: '2025-12-31T00:00:00.000Z',
    lossCount: 8,
    playerName: 'delta',
    winCount: 6
  }
]);

/**
 * Build registered-session request headers for UC-29 tests.
 * @param {string} sessionId
 */
export function registeredLeaderboardHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

/**
 * Build admin-session request headers for UC-29 tests.
 * @param {string} sessionId
 */
export function adminLeaderboardHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

/**
 * Build guest-session request headers for UC-29 tests.
 * @param {string} guestSessionId
 */
export function guestLeaderboardHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Create a reusable UC-29 test harness.
 * @param {{
 *   leaderboardRows?: typeof DEFAULT_LEADERBOARD_ROWS,
 *   testControls?: Record<string, unknown>
 * }} options
 */
export async function createUc29Harness({
  leaderboardRows = DEFAULT_LEADERBOARD_ROWS,
  testControls = {}
} = {}) {
  const mergedControls = {
    ...testControls,
    competitiveLeaderboardRows: leaderboardRows
  };
  const { app, context } = createTestApp({ testControls: mergedControls });
  const server = await startTestServer(app);

  const primaryPlayer = await seedRegisteredAccount(context, {
    accountId: 'account-uc29-alfa',
    createProfile: false,
    suffix: 'uc29-alfa',
    username: 'alfa'
  });
  const secondaryPlayer = await seedRegisteredAccount(context, {
    accountId: 'account-uc29-bravo',
    createProfile: false,
    suffix: 'uc29-bravo',
    username: 'bravo'
  });
  const thirdPlayer = await seedRegisteredAccount(context, {
    accountId: 'account-uc29-charlie',
    createProfile: false,
    suffix: 'uc29-charlie',
    username: 'charlie'
  });
  await seedRegisteredAccount(context, {
    accountId: 'account-uc29-delta',
    createProfile: false,
    suffix: 'uc29-delta',
    username: 'delta'
  });
  const adminAccount = await seedRegisteredAccount(context, {
    accountId: 'account-uc29-admin',
    createProfile: false,
    role: 'admin',
    suffix: 'uc29-admin',
    username: 'admin_uc29'
  });

  const registeredSession = seedSession(context, {
    accountId: primaryPlayer.accountId,
    role: 'registered_user',
    sessionId: 'session-uc29-registered'
  });
  const adminSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'admin',
    sessionId: 'session-uc29-admin'
  });
  const backendServiceSession = seedSession(context, {
    accountId: adminAccount.accountId,
    role: 'backend_service',
    sessionId: 'session-uc29-service'
  });
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-uc29'
  });

  const policy = context.competitiveLeaderboard.policies.competitiveLeaderboardPolicy;
  const scopedRows = policy.mapRowsToScopedEntries(leaderboardRows);
  const primaryScopedRow = scopedRows.find((row) => row.accountId === primaryPlayer.accountId);
  const secondaryScopedRow = scopedRows.find((row) => row.accountId === secondaryPlayer.accountId);
  const tertiaryScopedRow = scopedRows.find((row) => row.accountId === thirdPlayer.accountId);

  return {
    adminAccount,
    adminHeaders: adminLeaderboardHeaders(adminSession.sessionId),
    adminSession,
    app,
    close: async () => server.close(),
    context,
    guestHeaders: guestLeaderboardHeaders(guestSession.guestSessionId),
    guestSession,
    primaryPlayer,
    primarySeasonQualifier: primaryScopedRow?.seasonQualifier ?? '2026',
    primaryRegionQualifier: primaryScopedRow?.regionQualifier ?? 'na',
    registeredHeaders: registeredLeaderboardHeaders(registeredSession.sessionId),
    registeredSession,
    secondaryPlayer,
    secondaryRegionQualifier: secondaryScopedRow?.regionQualifier ?? 'eu',
    serviceHeaders: registeredLeaderboardHeaders(backendServiceSession.sessionId),
    tertiarySeasonQualifier: tertiaryScopedRow?.seasonQualifier ?? '2026'
  };
}
