/* Purpose: Verify UC-25 ensure contract semantics for baseline creation, reuse, and request validation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postCompetitiveRatingEnsure } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('POST /api/competitive-rating/ensure returns baseline_created then existing_rating', async () => {
  const harness = await createUc25Harness({ withExistingRating: false });

  try {
    assert.equal(harness.context.models.playerCompetitiveProfileModel.countAll(), 0);

    const created = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      {
        ...harness.registeredHeaders,
        'x-request-id': 'coverage-post-request-id'
      }
    );
    const existing = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );

    assert.equal(created.status, 201);
    assert.equal(created.body.status, 'baseline_created');
    assert.equal(created.body.requestedContext, 'competitive_profile');
    assert.equal(created.body.messageCode, 'NONE');
    assert.equal(created.body.contextAccessAllowed, true);
    assert.equal(typeof created.body.eloRating, 'number');
    assert.equal(typeof created.body.initializedAt, 'string');

    assert.equal(existing.status, 200);
    assert.equal(existing.body.status, 'existing_rating');
    assert.equal(existing.body.requestedContext, 'ranked_queue');
    assert.equal(existing.body.messageCode, 'NONE');
    assert.equal(existing.body.contextAccessAllowed, true);
    assert.equal(existing.body.eloRating, created.body.eloRating);
    assert.equal(existing.body.initializedAt, created.body.initializedAt);

    assert.equal(harness.context.models.playerCompetitiveProfileModel.countAll(), 1);
  } finally {
    await harness.close();
  }
});

test('POST /api/competitive-rating/ensure rejects invalid contexts and missing sessions', async () => {
  const harness = await createUc25Harness();

  try {
    const invalidContext = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'invalid_context'
      },
      harness.registeredHeaders
    );
    const missingSession = await postCompetitiveRatingEnsure(harness.app, {
      requestedContext: 'competitive_profile'
    });

    assert.equal(invalidContext.status, 400);
    assert.equal(invalidContext.body.errorCode, 'COMPETITIVE_RATING_INVALID_CONTEXT');

    assert.equal(missingSession.status, 401);
    assert.equal(missingSession.body.errorCode, 'COMPETITIVE_RATING_SESSION_INVALID');
  } finally {
    await harness.close();
  }
});
