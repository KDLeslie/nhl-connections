/* Purpose: Verify UC-027 restricted-mode contract semantics so exact values are suppressed behind rating_hidden states. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('GET /api/matches/:matchId/participants/ratings returns rating_hidden items for non-ranked or privacy-restricted matches', async () => {
  const nonRankedHarness = await createUc27Harness({
    matchMode: 'non_ranked'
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

    for (const response of [nonRankedResponse, privacyResponse]) {
      assert.equal(response.status, 200);
      assert.equal(response.body.panelState, 'loaded');
      assert.equal(response.body.visibilityPolicy, 'restricted_rating_hidden');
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
    await privacyHarness.close();
  }
});
