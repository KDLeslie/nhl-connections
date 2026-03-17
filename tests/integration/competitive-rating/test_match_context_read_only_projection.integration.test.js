/* Purpose: Verify active-match projection is read-only and does not mutate stored rating state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('match-context projection remains read-only while returning server-authoritative rating data', async () => {
  const harness = await createUc25Harness({ withExistingRating: true });

  try {
    const before = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );
    const serviceRead = harness.context.competitiveRating.services.competitiveRatingReadService.getCurrentRating(
      {
        accountId: harness.registeredAccount.accountId,
        correlationRequestId: 'uc25-read-only-projection'
      }
    );
    const ensureMatch = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_match'
      },
      harness.registeredHeaders
    );
    const getResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);
    const after = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );

    assert.equal(serviceRead.status, 'available');
    assert.equal(serviceRead.matchProjection.displayContext, 'ranked_match');
    assert.equal(serviceRead.matchProjection.accountId, harness.registeredAccount.accountId);
    assert.equal(serviceRead.matchProjection.eloRating, before?.eloRating);

    assert.equal(ensureMatch.status, 200);
    assert.equal(ensureMatch.body.status, 'existing_rating');
    assert.equal(getResponse.status, 200);
    assert.equal(getResponse.body.eloRating, before?.eloRating);

    assert.equal(after?.eloRating, before?.eloRating);
    assert.equal(after?.matchHistoryEnabled, before?.matchHistoryEnabled);
  } finally {
    await harness.close();
  }
});
