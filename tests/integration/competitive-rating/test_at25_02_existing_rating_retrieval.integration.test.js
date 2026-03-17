/* Purpose: Verify AT-25-02 existing-rating continuity across profile, queue, and match contexts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('existing ratings are reused consistently across all approved competitive contexts', async () => {
  const harness = await createUc25Harness({ withExistingRating: true });

  try {
    const fromProfile = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );
    const fromQueue = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );
    const fromMatch = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_match'
      },
      harness.registeredHeaders
    );
    const readResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);

    assert.equal(fromProfile.status, 200);
    assert.equal(fromQueue.status, 200);
    assert.equal(fromMatch.status, 200);
    assert.equal(fromProfile.body.status, 'existing_rating');
    assert.equal(fromQueue.body.status, 'existing_rating');
    assert.equal(fromMatch.body.status, 'existing_rating');

    assert.equal(fromProfile.body.eloRating, fromQueue.body.eloRating);
    assert.equal(fromQueue.body.eloRating, fromMatch.body.eloRating);
    assert.equal(readResponse.status, 200);
    assert.equal(readResponse.body.eloRating, fromProfile.body.eloRating);
    assert.deepEqual(readResponse.body.visibleContexts, [
      'competitive_profile',
      'ranked_queue',
      'ranked_match'
    ]);
  } finally {
    await harness.close();
  }
});
