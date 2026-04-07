/* Purpose: Verify AT-27-04 non-ranked matches still show exact values when ratings exist and keep names visible. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('non-ranked and privacy-restricted matches still show exact ratings while preserving participant labels', async () => {
  const harness = await createUc27Harness({
    matchMode: 'non_ranked'
  });

  try {
    const response = await getMatchParticipantRatings(
      harness.app,
      harness.matchId,
      {
        phase: 'in_match',
        source: 'panel_open'
      },
      harness.registeredViewerHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.visibilityPolicy, 'exact_rating_display');
    assert.equal(
      response.body.participants.every(
        (participant) =>
          participant.ratingState === 'exact_rating' &&
          typeof participant.exactEloRating === 'number' &&
          typeof participant.displayName === 'string'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});
