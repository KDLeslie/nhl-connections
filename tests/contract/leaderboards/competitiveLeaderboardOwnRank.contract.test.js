/* Purpose: Verify UC-29 own-rank context contract semantics including guest gating and admin parity. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveLeaderboard } from '../../../backend/tests/helpers/http.js';
import { createUc29Harness } from '../../helpers/uc29-test-harness.js';

function createExtendedRows() {
  const rows = [];

  for (let index = 0; index < 11; index += 1) {
    rows.push({
      accountId: `account-uc29-extra-${index}`,
      eloRating: 2000 - index,
      initializedAt: '2026-01-01T00:00:00.000Z',
      lossCount: index,
      playerName: `extra-${index}`,
      winCount: 20 - index
    });
  }

  rows.push({
    accountId: 'account-uc29-alfa',
    eloRating: 1200,
    initializedAt: '2026-01-01T00:00:00.000Z',
    lossCount: 7,
    playerName: 'alfa',
    winCount: 4
  });

  return rows;
}

test('GET /api/leaderboards/competitive returns highlighted, separate-rank, and unranked own-rank contexts', async () => {
  const highlightedHarness = await createUc29Harness();
  const separateHarness = await createUc29Harness({
    leaderboardRows: createExtendedRows()
  });
  const unrankedHarness = await createUc29Harness({
    leaderboardRows: [
      {
        accountId: 'account-uc29-bravo',
        eloRating: 1333,
        initializedAt: '2026-01-02T00:00:00.000Z',
        lossCount: 4,
        playerName: 'bravo',
        winCount: 5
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
    const separate = await getCompetitiveLeaderboard(
      separateHarness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      separateHarness.registeredHeaders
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

    assert.equal(separate.status, 200);
    assert.equal(separate.body.ownRankContext.contextState, 'separate_rank_summary');
    assert.equal(separate.body.ownRankContext.rankPosition, 12);
    assert.equal(separate.body.entries.some((entry) => entry.isRequestingPlayer), false);

    assert.equal(unranked.status, 200);
    assert.equal(unranked.body.ownRankContext.contextState, 'unranked');
    assert.equal(unranked.body.ownRankContext.rankPosition, null);
  } finally {
    await highlightedHarness.close();
    await separateHarness.close();
    await unrankedHarness.close();
  }
});

test('GET /api/leaderboards/competitive omits guest personalization and keeps admin output player-facing', async () => {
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
    const adminResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.adminHeaders
    );
    const registeredResponse = await getCompetitiveLeaderboard(
      harness.app,
      {
        scope: 'global',
        source: 'page_open'
      },
      harness.registeredHeaders
    );

    assert.equal(guestResponse.status, 200);
    assert.equal('ownRankContext' in guestResponse.body, false);
    assert.equal(guestResponse.body.entries.every((entry) => entry.isRequestingPlayer === false), true);

    assert.equal(adminResponse.status, 200);
    assert.equal(adminResponse.body.scope, registeredResponse.body.scope);
    assert.equal(adminResponse.body.panelState, registeredResponse.body.panelState);
    assert.deepEqual(
      Object.keys(adminResponse.body.entries[0]).sort(),
      Object.keys(registeredResponse.body.entries[0]).sort()
    );
    assert.equal(typeof adminResponse.body.ownRankContext.contextState, 'string');
  } finally {
    await harness.close();
  }
});
