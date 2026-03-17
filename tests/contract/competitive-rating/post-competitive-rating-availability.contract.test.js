/* Purpose: Verify UC-25 guest restriction and temporary-unavailable ensure responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postCompetitiveRatingEnsure } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('POST /api/competitive-rating/ensure returns guest_restricted payloads for guest callers', async () => {
  const harness = await createUc25Harness();

  try {
    const response = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.guestHeaders
    );

    assert.equal(response.status, 403);
    assert.equal(response.body.status, 'guest_restricted');
    assert.equal(response.body.requestedContext, 'ranked_queue');
    assert.equal(response.body.messageCode, 'ACCOUNT_REQUIRED');
    assert.equal(response.body.contextAccessAllowed, false);
    assert.equal(Object.hasOwn(response.body, 'eloRating'), false);
  } finally {
    await harness.close();
  }
});

test('POST /api/competitive-rating/ensure returns temporary-unavailable storage outcomes per context', async () => {
  const profileHarness = await createUc25Harness({
    testControls: {
      competitiveRatingStorageFailuresRemaining: 1
    }
  });
  const queueHarness = await createUc25Harness({
    testControls: {
      competitiveRatingStorageFailuresRemaining: 1
    }
  });

  try {
    const profileResponse = await postCompetitiveRatingEnsure(
      profileHarness.app,
      {
        requestedContext: 'competitive_profile'
      },
      profileHarness.registeredHeaders
    );
    const queueResponse = await postCompetitiveRatingEnsure(
      queueHarness.app,
      {
        requestedContext: 'ranked_queue'
      },
      queueHarness.registeredHeaders
    );

    assert.equal(profileResponse.status, 503);
    assert.equal(profileResponse.body.status, 'temporary_unavailable');
    assert.equal(profileResponse.body.reason, 'storage_unavailable');
    assert.equal(profileResponse.body.contextAccessAllowed, true);
    assert.equal(profileResponse.body.rankedEntryBlocked, false);
    assert.equal(profileResponse.body.retryable, true);
    assert.equal(Object.hasOwn(profileResponse.body, 'eloRating'), false);

    assert.equal(queueResponse.status, 503);
    assert.equal(queueResponse.body.status, 'temporary_unavailable');
    assert.equal(queueResponse.body.reason, 'storage_unavailable');
    assert.equal(queueResponse.body.contextAccessAllowed, false);
    assert.equal(queueResponse.body.rankedEntryBlocked, true);
    assert.equal(queueResponse.body.retryable, true);
  } finally {
    await profileHarness.close();
    await queueHarness.close();
  }
});

test('POST /api/competitive-rating/ensure returns existing-record-invalid without baseline overwrite', async () => {
  const invalidAccounts = {};
  const harness = await createUc25Harness({
    testControls: {
      invalidCompetitiveRatingAccounts: invalidAccounts
    },
    withExistingRating: true
  });

  try {
    invalidAccounts[harness.registeredAccount.accountId] = true;

    const response = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.status, 'temporary_unavailable');
    assert.equal(response.body.reason, 'existing_record_invalid');
    assert.equal(response.body.contextAccessAllowed, true);
    assert.equal(response.body.rankedEntryBlocked, false);

    const persisted = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.registeredAccount.accountId
    );
    assert.equal(typeof persisted?.eloRating, 'number');
  } finally {
    await harness.close();
  }
});
