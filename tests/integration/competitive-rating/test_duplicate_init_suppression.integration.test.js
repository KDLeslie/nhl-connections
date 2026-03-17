/* Purpose: Verify duplicate first-time initialization attempts collapse to one persisted rating. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postCompetitiveRatingEnsure } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('duplicate initialization races emit suppression evidence and keep one rating record', async () => {
  const harness = await createUc25Harness({ withExistingRating: false });
  const originalCreate =
    harness.context.models.playerCompetitiveProfileModel.create.bind(
      harness.context.models.playerCompetitiveProfileModel
    );

  try {
    harness.context.models.playerCompetitiveProfileModel.create = (profile) => {
      originalCreate(profile);
      const duplicateError = new Error(
        'UNIQUE constraint failed: player_competitive_profiles.account_id'
      );
      throw duplicateError;
    };

    const ensureResponse = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );

    assert.equal(ensureResponse.status, 200);
    assert.equal(ensureResponse.body.status, 'existing_rating');
    assert.equal(harness.context.models.playerCompetitiveProfileModel.countAll(), 1);

    const events =
      harness.context.competitiveRating.services.competitiveRatingOperationalEventService.listEvents();
    assert.equal(events.some((event) => event.eventType === 'duplicate_init_suppressed'), true);
  } finally {
    harness.context.models.playerCompetitiveProfileModel.create = originalCreate;
    await harness.close();
  }
});
