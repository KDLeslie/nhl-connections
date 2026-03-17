/* Purpose: Verify UC-25 retrieval contract semantics for available, missing, and guest-restricted outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getCompetitiveRating } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('GET /api/competitive-rating returns the current stored rating for registered users', async () => {
  const harness = await createUc25Harness({ withExistingRating: true });

  try {
    const response = await getCompetitiveRating(harness.app, {
      ...harness.registeredHeaders,
      'x-request-id': 'coverage-get-request-id'
    });

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.eloRating, 'number');
    assert.equal(typeof response.body.initializedAt, 'string');
    assert.equal(typeof response.body.lastRetrievedAt, 'string');
    assert.deepEqual(response.body.visibleContexts, [
      'competitive_profile',
      'ranked_queue',
      'ranked_match'
    ]);
  } finally {
    await harness.close();
  }
});

test('GET /api/competitive-rating returns 409 for missing ratings and 403 for guest access', async () => {
  const harness = await createUc25Harness({ withExistingRating: false });

  try {
    const missing = await getCompetitiveRating(harness.app, harness.registeredHeaders);
    const guest = await getCompetitiveRating(harness.app, harness.guestHeaders);

    assert.equal(missing.status, 409);
    assert.equal(missing.body.errorCode, 'COMPETITIVE_RATING_NOT_INITIALIZED');
    assert.equal(missing.body.nextAction, 'call_ensure');

    assert.equal(guest.status, 403);
    assert.equal(guest.body.errorCode, 'COMPETITIVE_RATING_ACCOUNT_REQUIRED');
  } finally {
    await harness.close();
  }
});
