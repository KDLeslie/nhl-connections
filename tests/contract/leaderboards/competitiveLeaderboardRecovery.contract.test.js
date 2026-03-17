/* Purpose: Verify UC-29 recovery contract semantics for temporary failures, empty states, and stale-result suppression. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveLeaderboard } from '../../../backend/tests/helpers/http.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

test('GET /api/leaderboards/competitive returns temporary-unavailable payloads with retry semantics', async () => {
  const harness = await createUc29Harness({
    testControls: {
      competitiveLeaderboardTemporaryFailuresRemaining: 2
    }
  });

  try {
    const firstFailure = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const secondFailure = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'auto_retry'
      },
      harness.registeredHeaders
    );
    const recovery = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'manual_retry'
      },
      harness.registeredHeaders
    );

    assert.equal(firstFailure.status, 503);
    assert.equal(firstFailure.body.panelState, 'temporary_unavailable');
    assert.equal(firstFailure.body.retryable, true);
    assert.equal(firstFailure.body.autoRetryScheduled, true);
    assert.equal(firstFailure.body.manualRetryAvailable, true);
    assert.equal(firstFailure.body.nextAutoRetrySeconds <= 5, true);

    assert.equal(secondFailure.status, 503);
    assert.equal(secondFailure.body.nextAutoRetrySeconds <= 15, true);
    assert.equal(secondFailure.body.nextAutoRetrySeconds >= 5, true);

    assert.equal(recovery.status, 200);
    assert.equal(['loaded', 'empty'].includes(recovery.body.panelState), true);
  } finally {
    await harness.close();
  }
});

test('GET /api/leaderboards/competitive returns empty states with fallback views and suppresses stale requests', async () => {
  const harness = await createUc29Harness({
    testControls: {
      competitiveLeaderboardResponseDelayMsByView: {
        'global:none': 40
      }
    }
  });

  try {
    const emptyResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: '2099',
        scope: 'seasonal',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );
    const guestEmptyResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: '2099',
        scope: 'seasonal',
        source: 'view_switch'
      },
      harness.guestHeaders
    );

    assert.equal(emptyResponse.status, 200);
    assert.equal(emptyResponse.body.panelState, 'empty');
    assert.equal(emptyResponse.body.stateMessageKey, 'COMPETITIVE_LEADERBOARD_EMPTY');
    assert.equal(Array.isArray(emptyResponse.body.availableFallbackViews), true);
    assert.equal(emptyResponse.body.availableFallbackViews.length > 0, true);

    assert.equal(guestEmptyResponse.status, 200);
    assert.equal(guestEmptyResponse.body.panelState, 'empty');
    assert.equal('ownRankContext' in guestEmptyResponse.body, false);

    const staleRequest = getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const currentRequest = getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: harness.primaryRegionQualifier,
        scope: 'regional',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );

    const [staleResponse, currentResponse] = await Promise.all([staleRequest, currentRequest]);

    assert.equal(staleResponse.status, 409);
    assert.equal(
      staleResponse.body.errorCode,
      'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED'
    );

    assert.equal(currentResponse.status, 200);
    assert.equal(currentResponse.body.scope, 'regional');
  } finally {
    await harness.close();
  }
});
