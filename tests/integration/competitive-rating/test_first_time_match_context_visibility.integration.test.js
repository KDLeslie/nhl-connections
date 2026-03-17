/* Purpose: Verify first-time ensure from ranked-match context exposes the same rating through read-only retrieval. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('first-time ranked-match ensure creates a baseline and keeps match projection read-only', async () => {
  const harness = await createUc25Harness({ withExistingRating: false });

  try {
    const ensureResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_match'
      },
      harness.registeredHeaders
    );
    const readResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);
    const serviceRead = harness.context.competitiveRating.services.competitiveRatingReadService.getCurrentRating(
      {
        accountId: harness.registeredAccount.accountId,
        correlationRequestId: 'uc25-match-projection'
      }
    );

    assert.equal(ensureResponse.status, 201);
    assert.equal(ensureResponse.body.status, 'baseline_created');
    assert.equal(ensureResponse.body.requestedContext, 'ranked_match');
    assert.equal(ensureResponse.body.contextAccessAllowed, true);

    assert.equal(readResponse.status, 200);
    assert.equal(readResponse.body.eloRating, ensureResponse.body.eloRating);
    assert.equal(readResponse.body.visibleContexts.includes('ranked_match'), true);

    assert.equal(serviceRead.status, 'available');
    assert.equal(serviceRead.matchProjection.displayContext, 'ranked_match');
    assert.equal(serviceRead.matchProjection.eloRating, ensureResponse.body.eloRating);
    assert.equal(serviceRead.matchProjection.warningState, 'none');
  } finally {
    await harness.close();
  }
});
