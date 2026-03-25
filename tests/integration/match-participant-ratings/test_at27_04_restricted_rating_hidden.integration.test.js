/* Purpose: Verify AT-27-04 restricted display replaces exact values with rating_hidden while keeping names visible. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchParticipantRatings } from '../../../backend/tests/helpers/http.js';
import { createUc27Harness } from '../../helpers/uc27-test-harness.js';

test('non-ranked and privacy-restricted matches hide exact ratings while preserving participant labels', async () => {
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
    assert.equal(response.body.visibilityPolicy, 'restricted_rating_hidden');
    assert.equal(
      response.body.participants.every(
        (participant) =>
          participant.ratingState === 'rating_hidden' &&
          participant.exactEloRating === null &&
          typeof participant.displayName === 'string'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});
