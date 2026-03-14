/* Purpose: Verify the UC-04 profile API contract for registered, guest, error, and session-denial responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedMatchHistory, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { getProfileHistory, getProfileSummary, startTestServer } from '../helpers/http.js';
import { createTestApp } from '../helpers/test-app.js';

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

test('registered profile summary and history follow the documented success contract', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    eloRating: 1420,
    suffix: 'profile-contract-success'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'profile-contract-session'
  });
  seedMatchHistory(context, {
    accountId: account.accountId,
    games: Array.from({ length: 6 }, (_, index) => ({
      gameId: `game-${index + 1}`,
      opponentLabel: `Opponent ${index + 1}`,
      outcome: index % 2 === 0 ? 'win' : 'loss',
      playedAt: `2026-03-14T0${index}:00:00.000Z`
    }))
  });
  const server = await startTestServer(app);

  try {
    const summary = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));
    const history = await getProfileHistory(server.baseUrl, registeredHeaders(session.sessionId));

    assert.equal(summary.status, 200);
    assert.equal(summary.body.playerType, 'registered_user');
    assert.equal(summary.body.autoRefreshEnabled, false);
    assert.equal(summary.body.recentGames.length, 5);
    assert.equal(history.status, 200);
    assert.equal(history.body.accountId, account.accountId);
    assert.equal(history.body.games.length, 6);
  } finally {
    await server.close();
  }
});

test('guest profile summary succeeds while guest full-history requests are forbidden', async () => {
  const { app, context } = createTestApp();
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-contract'
  });
  const server = await startTestServer(app);

  try {
    const summary = await getProfileSummary(server.baseUrl, guestHeaders(guestSession.guestSessionId));
    const history = await getProfileHistory(server.baseUrl, guestHeaders(guestSession.guestSessionId));

    assert.equal(summary.status, 200);
    assert.equal(summary.body.playerType, 'guest_user');
    assert.equal(summary.body.eloRating, 1000);
    assert.deepEqual(summary.body.recentGames, []);
    assert.equal(history.status, 403);
    assert.equal(history.body.errorCode, 'PROFILE_HISTORY_REGISTERED_ONLY');
  } finally {
    await server.close();
  }
});

test('partial, unavailable, invalid-session, and post-expiry refresh responses match the documented contract', async () => {
  const profileSummaryModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      profileSummaryModeByAccountId
    }
  });
  const partialAccount = await seedRegisteredAccount(context, {
    suffix: 'profile-contract-partial'
  });
  const failedAccount = await seedRegisteredAccount(context, {
    suffix: 'profile-contract-failed'
  });
  const partialSession = seedSession(context, {
    accountId: partialAccount.accountId,
    sessionId: 'partial-session'
  });
  const failedSession = seedSession(context, {
    accountId: failedAccount.accountId,
    sessionId: 'failed-session'
  });
  const expiringAccount = await seedRegisteredAccount(context, {
    suffix: 'profile-contract-expiring'
  });
  const expiringSession = seedSession(context, {
    accountId: expiringAccount.accountId,
    sessionId: 'expiring-session'
  });
  profileSummaryModeByAccountId[partialAccount.accountId] = 'missing_recent_games';
  profileSummaryModeByAccountId[failedAccount.accountId] = 'failed';
  const server = await startTestServer(app);

  try {
    const partial = await getProfileSummary(server.baseUrl, registeredHeaders(partialSession.sessionId));
    const failed = await getProfileSummary(server.baseUrl, registeredHeaders(failedSession.sessionId));
    const invalid = await getProfileSummary(server.baseUrl, registeredHeaders('unknown-session'));
    const beforeExpiry = await getProfileSummary(server.baseUrl, registeredHeaders(expiringSession.sessionId));

    context.models.authenticatedSessionModel.update({
      ...expiringSession,
      status: 'terminated',
      terminatedAt: '2026-03-14T13:00:00.000Z',
      terminationReason: 'logout',
      updatedAt: '2026-03-14T13:00:00.000Z'
    });
    const afterExpiry = await getProfileSummary(server.baseUrl, registeredHeaders(expiringSession.sessionId));

    assert.equal(partial.status, 206);
    assert.deepEqual(partial.body.missingFields, ['recentGames']);
    assert.equal(failed.status, 503);
    assert.equal(failed.body.errorCode, 'PROFILE_UNAVAILABLE');
    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.recoveryAction, 'relogin');
    assert.equal(beforeExpiry.status, 200);
    assert.equal(afterExpiry.status, 401);
    assert.equal(afterExpiry.body.errorCode, 'PROFILE_ACCESS_DENIED_SESSION_INVALID');
  } finally {
    await server.close();
  }
});
