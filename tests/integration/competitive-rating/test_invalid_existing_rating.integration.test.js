/* Purpose: Verify unreadable existing-rating outcomes avoid silent baseline overwrites. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  postCompetitiveRatingEnsure
} from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('invalid existing rating records return temporary-unavailable and preserve persisted value', async () => {
  const invalidAccounts = new Set();
  const harness = await createUc25Harness({
    testControls: {
      invalidCompetitiveRatingAccounts: invalidAccounts
    },
    withExistingRating: true
  });

  try {
    invalidAccounts.add(harness.registeredAccount.accountId);
    const before = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );

    const getResponse = await getCompetitiveRating(harness.app, harness.registeredHeaders);
    const ensureResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );
    const after = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );

    assert.equal(getResponse.status, 503);
    assert.equal(getResponse.body.errorCode, 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE');
    assert.equal(getResponse.body.reason, 'existing_record_invalid');

    assert.equal(ensureResponse.status, 503);
    assert.equal(ensureResponse.body.status, 'temporary_unavailable');
    assert.equal(ensureResponse.body.reason, 'existing_record_invalid');
    assert.equal(ensureResponse.body.contextAccessAllowed, false);
    assert.equal(ensureResponse.body.rankedEntryBlocked, true);

    assert.equal(after?.eloRating, before?.eloRating);
  } finally {
    await harness.close();
  }
});
