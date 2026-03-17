/* Purpose: Verify UC-29 populated leaderboard retrieval, ordering, and qualifier validation contract semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveLeaderboard } from '../../../backend/tests/helpers/http.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

test('GET /api/leaderboards/competitive returns ordered populated rows for global and regional requests', async () => {
  const harness = await createUc29Harness();

  try {
    const globalResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {
        ...harness.registeredHeaders,
        'x-request-id': 'request-uc29-contract-global'
      }
    );
    const regionalResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: harness.primaryRegionQualifier,
        scope: 'regional',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );

    assert.equal(globalResponse.status, 200);
    assert.equal(globalResponse.body.panelState, 'loaded');
    assert.equal(globalResponse.body.stateMessageKey, 'COMPETITIVE_LEADERBOARD_LOADED');
    assert.equal(globalResponse.body.entries.length > 0, true);
    assert.equal(globalResponse.body.entries[0].playerName, 'alfa');

    globalResponse.body.entries.forEach((entry, index) => {
      assert.equal(entry.rankPosition, index + 1);
      assert.equal(typeof entry.playerId, 'string');
      assert.equal(typeof entry.playerName, 'string');
      assert.equal(typeof entry.currentElo, 'number');
      assert.equal(typeof entry.winCount, 'number');
      assert.equal(typeof entry.lossCount, 'number');
      assert.equal(typeof entry.isRequestingPlayer, 'boolean');
    });

    assert.equal(regionalResponse.status, 200);
    assert.equal(regionalResponse.body.scope, 'regional');
    assert.equal(regionalResponse.body.qualifier, harness.primaryRegionQualifier);
    assert.equal(
      ['loaded', 'empty'].includes(regionalResponse.body.panelState),
      true
    );
  } finally {
    await harness.close();
  }
});

test('GET /api/leaderboards/competitive validates qualifiers and source values', async () => {
  const harness = await createUc29Harness();

  try {
    const missingQualifier = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'regional',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const forbiddenQualifier = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: 'na',
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const invalidSource = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: /** @type {'page_open'} */ ('invalid_source')
      },
      harness.registeredHeaders
    );
    const invalidScope = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: /** @type {'global'} */ ('planetary'),
        source: 'page_open'
      },
      harness.registeredHeaders
    );

    assert.equal(missingQualifier.status, 400);
    assert.equal(
      missingQualifier.body.errorCode,
      'COMPETITIVE_LEADERBOARD_QUALIFIER_REQUIRED'
    );

    assert.equal(forbiddenQualifier.status, 400);
    assert.equal(
      forbiddenQualifier.body.errorCode,
      'COMPETITIVE_LEADERBOARD_QUALIFIER_NOT_ALLOWED'
    );

    assert.equal(invalidSource.status, 400);
    assert.equal(invalidSource.body.errorCode, 'COMPETITIVE_LEADERBOARD_INVALID_SOURCE');

    assert.equal(invalidScope.status, 400);
    assert.equal(invalidScope.body.errorCode, 'COMPETITIVE_LEADERBOARD_INVALID_SCOPE');
  } finally {
    await harness.close();
  }
});

test('GET /api/leaderboards/competitive enforces invalid-session and forbidden-role responses', async () => {
  const harness = await createUc29Harness();

  try {
    const missingSession = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {}
    );
    const invalidRegisteredSession = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {
        'x-session-id': 'session-invalid-uc29'
      }
    );
    const invalidGuestSession = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {
        'x-guest-session-id': 'guest-does-not-exist',
        'x-player-role': 'guest_user'
      }
    );
    const roleOnlyGuestHeader = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      {
        'x-player-role': 'guest_user'
      }
    );
    const forbiddenRole = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.serviceHeaders
    );

    assert.equal(missingSession.status, 401);
    assert.equal(
      missingSession.body.errorCode,
      'COMPETITIVE_LEADERBOARD_SESSION_INVALID'
    );

    assert.equal(invalidRegisteredSession.status, 401);
    assert.equal(
      invalidRegisteredSession.body.errorCode,
      'COMPETITIVE_LEADERBOARD_SESSION_INVALID'
    );

    assert.equal(invalidGuestSession.status, 401);
    assert.equal(
      invalidGuestSession.body.errorCode,
      'COMPETITIVE_LEADERBOARD_SESSION_INVALID'
    );

    assert.equal(roleOnlyGuestHeader.status, 401);
    assert.equal(
      roleOnlyGuestHeader.body.errorCode,
      'COMPETITIVE_LEADERBOARD_SESSION_INVALID'
    );

    assert.equal(forbiddenRole.status, 403);
    assert.equal(forbiddenRole.body.errorCode, 'COMPETITIVE_LEADERBOARD_FORBIDDEN');
  } finally {
    await harness.close();
  }
});
