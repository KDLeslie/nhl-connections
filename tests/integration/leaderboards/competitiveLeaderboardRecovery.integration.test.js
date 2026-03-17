/* Purpose: Verify UC-29 integration flow for temporary failures, empty fallback recovery, stale suppression, and operational event logging. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveLeaderboard } from '../../../backend/tests/helpers/http.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

test('temporary failures recover through retry while preserving canonical state keys', async () => {
  const harness = await createUc29Harness({
    testControls: {
      competitiveLeaderboardTemporaryFailuresRemaining: 1
    }
  });

  try {
    const failure = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const recovered = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'manual_retry'
      },
      harness.registeredHeaders
    );

    assert.equal(failure.status, 503);
    assert.equal(
      failure.body.stateMessageKey,
      'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
    );

    assert.equal(recovered.status, 200);
    assert.equal(
      ['COMPETITIVE_LEADERBOARD_LOADED', 'COMPETITIVE_LEADERBOARD_EMPTY'].includes(
        recovered.body.stateMessageKey
      ),
      true
    );

    const operationalEvents =
      harness.context.competitiveLeaderboard.services.competitiveLeaderboardService.listOperationalEvents();
    assert.equal(operationalEvents.length > 0, true);
    assert.equal(
      operationalEvents.some(
        (event) => event.eventType === 'leaderboard_retrieval_temporarily_unavailable'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});

test('empty views preserve fallback access and overlapping requests keep one current result', async () => {
  const harness = await createUc29Harness({
    testControls: {
      competitiveLeaderboardResponseDelayMsByView: {
        'global:none': 40
      }
    }
  });

  try {
    const empty = await getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: '2099',
        scope: 'seasonal',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );

    assert.equal(empty.status, 200);
    assert.equal(empty.body.panelState, 'empty');
    assert.equal(empty.body.availableFallbackViews.length > 0, true);

    const staleRequest = getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );
    const latestRequest = getCompetitiveLeaderboard(
      harness.app,
      {
        qualifier: harness.primaryRegionQualifier,
        scope: 'regional',
        source: 'view_switch'
      },
      harness.registeredHeaders
    );
    const [staleResult, latestResult] = await Promise.all([staleRequest, latestRequest]);

    assert.equal(staleResult.status, 409);
    assert.equal(
      staleResult.body.errorCode,
      'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED'
    );

    assert.equal(latestResult.status, 200);
    assert.equal(latestResult.body.scope, 'regional');

    const operationalEvents =
      harness.context.competitiveLeaderboard.services.competitiveLeaderboardService.listOperationalEvents();
    assert.equal(
      operationalEvents.some((event) => event.eventType === 'stale_result_suppressed'),
      true
    );
  } finally {
    await harness.close();
  }
});

test('leaderboard endpoint rejects missing sessions and non-player roles in integration flows', async () => {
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

    assert.equal(forbiddenRole.status, 403);
    assert.equal(forbiddenRole.body.errorCode, 'COMPETITIVE_LEADERBOARD_FORBIDDEN');
  } finally {
    await harness.close();
  }
});
