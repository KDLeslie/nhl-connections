/* Purpose: Verify AT-25-01 first-time baseline creation from competitive-profile access. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('first competitive-profile access creates one baseline rating and exposes it through retrieval', async () => {
  const harness = await createUc25Harness({ withExistingRating: false });

  try {
    const ensureResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );
    const readResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);

    assert.equal(ensureResponse.status, 201);
    assert.equal(ensureResponse.body.status, 'baseline_created');
    assert.equal(ensureResponse.body.requestedContext, 'competitive_profile');
    assert.equal(typeof ensureResponse.body.eloRating, 'number');

    assert.equal(readResponse.status, 200);
    assert.equal(readResponse.body.eloRating, ensureResponse.body.eloRating);
    assert.equal(readResponse.body.initializedAt, ensureResponse.body.initializedAt);

    const persisted = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );
    assert.equal(persisted?.eloRating, ensureResponse.body.eloRating);
    assert.equal(harness.context.models.playerCompetitiveProfileModel.countAll(), 1);
  } finally {
    await harness.close();
  }
});
