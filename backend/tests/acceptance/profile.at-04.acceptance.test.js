/* Purpose: Execute the clarified UC-04 acceptance scenarios as automated backend acceptance tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedMatchHistory, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { getProfileSummary, startTestServer } from '../helpers/http.js';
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

test('AT-04-01 returns a registered player snapshot with current ELO, win-loss, and recent games', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    eloRating: 1490,
    suffix: 'at-04-01'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'at-04-01-session'
  });
  seedMatchHistory(context, {
    accountId: account.accountId,
    games: [
      {
        gameId: 'at-04-01-game',
        opponentLabel: 'Playoff Rival',
        outcome: 'win',
        playedAt: '2026-03-14T12:00:00.000Z'
      }
    ]
  });
  const server = await startTestServer(app);

  try {
    const response = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));
    assert.equal(response.status, 200);
    assert.equal(response.body.eloRating, 1490);
    assert.equal(response.body.wins, 1);
    assert.equal(response.body.losses, 0);
    assert.equal(response.body.recentGames[0].opponentLabel, 'Playoff Rival');
  } finally {
    await server.close();
  }
});

test('AT-04-02 returns the limited guest snapshot payload', async () => {
  const { app, context } = createTestApp();
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'at-04-02-guest'
  });
  const server = await startTestServer(app);

  try {
    const response = await getProfileSummary(server.baseUrl, guestHeaders(guestSession.guestSessionId));
    assert.equal(response.status, 200);
    assert.equal(response.body.eloRating, 1000);
    assert.equal(response.body.wins, 0);
    assert.equal(response.body.losses, 0);
    assert.deepEqual(response.body.recentGames, []);
  } finally {
    await server.close();
  }
});

test('AT-04-03 and AT-04-04 keep the open snapshot stable and update it only on the next explicit request', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    eloRating: 1215,
    suffix: 'at-04-03'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'at-04-03-session'
  });
  const server = await startTestServer(app);

  try {
    const initial = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));

    context.models.playerCompetitiveProfileModel.updateByAccountId({
      accountId: account.accountId,
      eloRating: 1280,
      matchHistoryEnabled: true
    });

    assert.equal(initial.body.eloRating, 1215);

    const refreshed = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));
    assert.equal(refreshed.body.eloRating, 1280);
  } finally {
    await server.close();
  }
});

test('AT-04-05 returns clear unavailable and invalid-session responses', async () => {
  const profileSummaryModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      profileSummaryModeByAccountId
    }
  });
  const failedAccount = await seedRegisteredAccount(context, {
    suffix: 'at-04-05-failed'
  });
  const failedSession = seedSession(context, {
    accountId: failedAccount.accountId,
    sessionId: 'at-04-05-session'
  });
  profileSummaryModeByAccountId[failedAccount.accountId] = 'failed';
  const server = await startTestServer(app);

  try {
    const unavailable = await getProfileSummary(server.baseUrl, registeredHeaders(failedSession.sessionId));
    const invalid = await getProfileSummary(server.baseUrl, registeredHeaders('missing-session'));

    assert.equal(unavailable.status, 503);
    assert.equal(unavailable.body.errorCode, 'PROFILE_UNAVAILABLE');
    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.recoveryAction, 'relogin');
  } finally {
    await server.close();
  }
});

test('AT-04-06 returns partial data with explicit missing-field indicators for registered players', async () => {
  const profileSummaryModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      profileSummaryModeByAccountId
    }
  });
  const account = await seedRegisteredAccount(context, {
    suffix: 'at-04-06'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'at-04-06-session'
  });
  profileSummaryModeByAccountId[account.accountId] = 'missing_recent_games';
  const server = await startTestServer(app);

  try {
    const response = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));
    assert.equal(response.status, 206);
    assert.equal(response.body.availableData.eloRating, 1000);
    assert.deepEqual(response.body.missingFields, ['recentGames']);
  } finally {
    await server.close();
  }
});
