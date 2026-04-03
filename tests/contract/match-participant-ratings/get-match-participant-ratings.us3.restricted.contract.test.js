/* Purpose: Verify UC-027 non-ranked and privacy-restricted matches still expose exact ratings when available. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('GET /api/matches/:matchId/participants/ratings returns exact-rating items for non-ranked or privacy-restricted matches when ratings exist', async () => {
  const nonRankedHarness = await createUc27Harness({
    matchMode: 'non_ranked'
  });
  const privateLobbyHarness = await createUc27Harness({
    matchMode: 'private_lobby'
  });
  const privacyHarness = await createUc27Harness({
    privacyRestricted: true
  });

  try {
    const nonRankedResponse = await getMatchParticipantRatings(
      nonRankedHarness.app,
      nonRankedHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      nonRankedHarness.registeredViewerHeaders
    );
    const privacyResponse = await getMatchParticipantRatings(
      privacyHarness.app,
      privacyHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_refresh'
      },
      privacyHarness.registeredViewerHeaders
    );
    const privateLobbyResponse = await getMatchParticipantRatings(
      privateLobbyHarness.app,
      privateLobbyHarness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      privateLobbyHarness.registeredViewerHeaders
    );

    for (const response of [nonRankedResponse, privateLobbyResponse, privacyResponse]) {
      assert.equal(response.status, 200);
      assert.equal(response.body.panelState, 'loaded');
      assert.equal(response.body.visibilityPolicy, 'exact_rating_display');
      assert.equal(
        response.body.participants.every((participant) => {
          if (participant.ratingState !== 'exact_rating') {
            return false;
          }

          return typeof participant.exactEloRating === 'number';
        }),
        true
      );
    }
  } finally {
    await nonRankedHarness.close();
    await privateLobbyHarness.close();
    await privacyHarness.close();
  }
});
