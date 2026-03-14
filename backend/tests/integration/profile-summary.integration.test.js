/* Purpose: Verify the UC-04 profile API integrates profile data changes, guest rules, and fallback states end to end. */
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

test('registered profile snapshots stay unchanged until the next explicit request and then return updated data', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, {
    eloRating: 1200,
    suffix: 'profile-integration-refresh'
  });
  const session = seedSession(context, {
    accountId: account.accountId,
    sessionId: 'profile-refresh-session'
  });
  seedMatchHistory(context, {
    accountId: account.accountId,
    games: [
      {
        gameId: 'game-initial',
        opponentLabel: 'Original Opponent',
        outcome: 'win',
        playedAt: '2026-03-14T11:00:00.000Z'
      }
    ]
  });
  const server = await startTestServer(app);

  try {
    const firstSummary = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));

    context.models.playerCompetitiveProfileModel.updateByAccountId({
      accountId: account.accountId,
      eloRating: 1260,
      matchHistoryEnabled: true
    });
    seedMatchHistory(context, {
      accountId: account.accountId,
      games: [
        {
          gameId: 'game-updated',
          opponentLabel: 'Updated Opponent',
          outcome: 'loss',
          playedAt: '2026-03-14T12:30:00.000Z'
        }
      ]
    });

    assert.equal(firstSummary.body.eloRating, 1200);
    assert.equal(firstSummary.body.recentGames[0].opponentLabel, 'Original Opponent');

    const refreshedSummary = await getProfileSummary(server.baseUrl, registeredHeaders(session.sessionId));
    const history = await getProfileHistory(server.baseUrl, registeredHeaders(session.sessionId));

    assert.equal(refreshedSummary.body.eloRating, 1260);
    assert.equal(refreshedSummary.body.recentGames[0].opponentLabel, 'Updated Opponent');
    assert.equal(history.body.games.length, 2);
  } finally {
    await server.close();
  }
});

test('guest profile summaries always return default values with no recent games', async () => {
  const { app, context } = createTestApp();
  const guestSession = seedGuestSession(context, {
    guestSessionId: 'guest-integration'
  });
  const server = await startTestServer(app);

  try {
    const summary = await getProfileSummary(server.baseUrl, guestHeaders(guestSession.guestSessionId));

    assert.equal(summary.status, 200);
    assert.equal(summary.body.eloRating, 1000);
    assert.equal(summary.body.wins, 0);
    assert.equal(summary.body.losses, 0);
    assert.deepEqual(summary.body.recentGames, []);
  } finally {
    await server.close();
  }
});

test('registered profile integrations surface unavailable and partial states without leaking stale payloads', async () => {
  const profileSummaryModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      profileSummaryModeByAccountId
    }
  });
  const partialAccount = await seedRegisteredAccount(context, {
    suffix: 'profile-integration-partial'
  });
  const unavailableAccount = await seedRegisteredAccount(context, {
    suffix: 'profile-integration-failed'
  });
  const partialSession = seedSession(context, {
    accountId: partialAccount.accountId,
    sessionId: 'profile-partial-session'
  });
  const unavailableSession = seedSession(context, {
    accountId: unavailableAccount.accountId,
    sessionId: 'profile-failed-session'
  });
  profileSummaryModeByAccountId[partialAccount.accountId] = 'missing_recent_games';
  profileSummaryModeByAccountId[unavailableAccount.accountId] = 'failed';
  const server = await startTestServer(app);

  try {
    const partial = await getProfileSummary(server.baseUrl, registeredHeaders(partialSession.sessionId));
    const unavailable = await getProfileSummary(server.baseUrl, registeredHeaders(unavailableSession.sessionId));

    assert.equal(partial.status, 206);
    assert.equal(partial.body.availableData.wins, 0);
    assert.deepEqual(partial.body.missingFields, ['recentGames']);
    assert.equal(unavailable.status, 503);
    assert.equal(unavailable.body.message, 'Profile data is temporarily unavailable.');
    assert.equal(unavailable.body.retryHint, 'refresh_or_revisit_profile');
  } finally {
    await server.close();
  }
});
