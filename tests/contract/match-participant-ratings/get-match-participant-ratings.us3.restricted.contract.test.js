/* Purpose: Verify UC-027 non-ranked and privacy-restricted matches hide exact ratings while preserving participant visibility. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('GET /api/matches/:matchId/participants/ratings hides exact-rating items for non-ranked or privacy-restricted matches', async () => {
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

    const expectations = [
      {
        expectedVisibilityPolicy: 'non_ranked_rating_hidden',
        response: nonRankedResponse
      },
      {
        expectedVisibilityPolicy: 'non_ranked_rating_hidden',
        response: privateLobbyResponse
      },
      {
        expectedVisibilityPolicy: 'privacy_restricted_rating_hidden',
        response: privacyResponse
      }
    ];

    for (const { expectedVisibilityPolicy, response } of expectations) {
      assert.equal(response.status, 200);
      assert.equal(response.body.panelState, 'loaded');
      assert.equal(response.body.visibilityPolicy, expectedVisibilityPolicy);
      assert.equal(
        response.body.participants.every((participant) => {
          if (participant.ratingState !== 'rating_hidden') {
            return false;
          }

          return participant.exactEloRating === null;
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
