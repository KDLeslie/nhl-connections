/* Purpose: Verify AT-25-03 temporary-unavailable behavior for profile visibility and ranked blocking. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postCompetitiveRatingEnsure } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('temporary ensure failures warn profile access and block ranked contexts until persistence succeeds', async () => {
  const controls = {
    competitiveRatingStorageFailuresRemaining: 1
  };
  const harness = await createUc25Harness({
    testControls: controls,
    withExistingRating: false
  });
  const originalCreate =
    harness.context.models.playerCompetitiveProfileModel.create.bind(
      harness.context.models.playerCompetitiveProfileModel
    );

  try {
    const profileFailure = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );

    controls.competitiveRatingStorageFailuresRemaining = 1;
    const rankedFailure = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_match'
      },
      harness.registeredHeaders
    );

    harness.context.models.playerCompetitiveProfileModel.create = () => {
      throw new Error('simulated write failure');
    };
    const writeFailure = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );

    assert.equal(profileFailure.status, 503);
    assert.equal(profileFailure.body.contextAccessAllowed, true);
    assert.equal(profileFailure.body.rankedEntryBlocked, false);

    assert.equal(rankedFailure.status, 503);
    assert.equal(rankedFailure.body.contextAccessAllowed, false);
    assert.equal(rankedFailure.body.rankedEntryBlocked, true);

    assert.equal(writeFailure.status, 503);
    assert.equal(writeFailure.body.reason, 'storage_unavailable');

    const persisted = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );
    assert.equal(persisted, null);
  } finally {
    harness.context.models.playerCompetitiveProfileModel.create = originalCreate;
    await harness.close();
  }
});
