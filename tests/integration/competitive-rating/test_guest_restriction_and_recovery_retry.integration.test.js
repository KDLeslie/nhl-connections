/* Purpose: Verify AT-25-04 guest restrictions and retry-after-recovery baseline creation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('guest requests are restricted and registered retries recover once storage is available', async () => {
  const controls = {
    competitiveRatingStorageFailuresRemaining: 1
  };
  const harness = await createUc25Harness({
    testControls: controls,
    withExistingRating: false
  });

  try {
    const guestResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.guestHeaders
    );
    const blockedResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );
    const recoveredResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );
    const readResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);

    assert.equal(guestResponse.status, 403);
    assert.equal(guestResponse.body.status, 'guest_restricted');

    assert.equal(blockedResponse.status, 503);
    assert.equal(blockedResponse.body.rankedEntryBlocked, true);
    assert.equal(blockedResponse.body.contextAccessAllowed, false);

    assert.equal(recoveredResponse.status, 201);
    assert.equal(recoveredResponse.body.status, 'baseline_created');

    assert.equal(readResponse.status, 200);
    assert.equal(readResponse.body.eloRating, recoveredResponse.body.eloRating);
    assert.equal(harness.context.models.playerCompetitiveProfileModel.countAll(), 1);
  } finally {
    await harness.close();
  }
});
