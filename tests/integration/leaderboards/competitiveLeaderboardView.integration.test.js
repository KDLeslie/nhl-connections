/* Purpose: Verify UC-29 integration flow for populated leaderboard loading, view switching, and SQLite-backed fallback reads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveLeaderboard,
  startTestServer
} from '../../../backend/tests/helpers/http.js';
import {
  seedMatchHistory,
  seedRegisteredAccount,
  seedSession
} from '../../../backend/tests/helpers/auth-fixtures.js';
import { createTestApp } from '../../../backend/tests/helpers/test-app.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

test('view switching keeps the latest selected leaderboard view as current', async () => {
  const harness = await createUc29Harness();

  try {
    const initial = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const switched = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: harness.primaryRegionQualifier,
        scope: 'regional',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );

    assert.equal(initial.status, 200);
    assert.equal(initial.body.scope, 'global');
    assert.equal(initial.body.panelState, 'loaded');

    assert.equal(switched.status, 200);
    assert.equal(switched.body.scope, 'regional');
    assert.equal(switched.body.qualifier, harness.primaryRegionQualifier);
    assert.equal(['loaded', 'empty'].includes(switched.body.panelState), true);
  } finally {
    await harness.close();
  }
});

test('leaderboard repository reads SQLite-backed rows when no test override dataset is provided', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const seededAccount = await seedRegisteredAccount(context, {
      accountId: 'account-uc29-sqlite',
      createProfile: true,
      eloRating: 1700,
      suffix: 'uc29-sqlite',
      username: 'sqlite_player'
    });
    await seedRegisteredAccount(context, {
      accountId: 'account-uc29-sqlite-nomatch',
      createProfile: true,
      eloRating: 1200,
      suffix: 'uc29-sqlite-nomatch',
      username: 'sqlite_nomatch'
    });
    seedMatchHistory(context, {
      accountId: seededAccount.accountId,
      games: [
        {
          gameId: 'game-uc29-sqlite-win',
          opponentLabel: 'opponent-win',
          outcome: 'win',
          playedAt: '2026-03-17T00:00:00.000Z'
        },
        {
          gameId: 'game-uc29-sqlite-loss',
          opponentLabel: 'opponent-loss',
          outcome: 'loss',
          playedAt: '2026-03-17T00:10:00.000Z'
        }
      ]
    });
    const session = seedSession(context, {
      accountId: seededAccount.accountId,
      role: 'registered_user',
      sessionId: 'session-uc29-sqlite'
    });

    const response = await getCompetitiveLeaderboard(
      app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {
        'x-session-id': session.sessionId
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.panelState, 'loaded');
    assert.equal(response.body.entries.some((entry) => entry.playerName === 'sqlite_player'), true);
    assert.equal(response.body.entries.some((entry) => entry.playerName === 'sqlite_nomatch'), true);
  } finally {
    await server.close();
  }
});
