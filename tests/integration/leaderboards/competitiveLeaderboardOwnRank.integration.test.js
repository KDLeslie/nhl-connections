/* Purpose: Verify UC-29 integration flow for highlighted own-rank, separate-rank summary, unranked state, and guest behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveLeaderboard } from '../../../backend/tests/helpers/http.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

test('own-rank context supports highlighted and unranked integration paths', async () => {
  const highlightedHarness = await createUc29Harness();
  const unrankedHarness = await createUc29Harness({
    leaderboardRows: [
      {
        accountId: 'account-uc29-bravo',
        eloRating: 1400,
        initializedAt: '2026-01-01T00:00:00.000Z',
        lossCount: 3,
        playerName: 'bravo',
        winCount: 8
      }
    ]
  });

  try {
    const highlighted = await getCompetitiveLeaderboard(
      highlightedHarness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      highlightedHarness.registeredHeaders
    );
    const unranked = await getCompetitiveLeaderboard(
      unrankedHarness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      unrankedHarness.registeredHeaders
    );

    assert.equal(highlighted.status, 200);
    assert.equal(highlighted.body.ownRankContext.contextState, 'highlighted_in_view');
    assert.equal(highlighted.body.entries.some((entry) => entry.isRequestingPlayer), true);

    assert.equal(unranked.status, 200);
    assert.equal(unranked.body.ownRankContext.contextState, 'unranked');
    assert.equal(unranked.body.entries.every((entry) => entry.isRequestingPlayer === false), true);
  } finally {
    await highlightedHarness.close();
    await unrankedHarness.close();
  }
});

test('guest sessions can read leaderboard rows without personalized own-rank context', async () => {
  const harness = await createUc29Harness();

  try {
    const guestResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.guestHeaders
    );

    assert.equal(guestResponse.status, 200);
    assert.equal('ownRankContext' in guestResponse.body, false);
    assert.equal(guestResponse.body.entries.length > 0, true);
    assert.equal(guestResponse.body.entries.every((entry) => entry.isRequestingPlayer === false), true);
  } finally {
    await harness.close();
  }
});
