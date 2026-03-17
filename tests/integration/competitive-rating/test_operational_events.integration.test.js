/* Purpose: Verify UC-25 operational events are emitted and metadata is secret-safe. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postCompetitiveRatingEnsure } from '../../../backend/tests/helpers/http.js';
import { createUc25Harness } from '../../helpers/uc25-test-harness.js';

test('operational events capture outage, invalid-record, and duplicate suppression with redacted metadata', async () => {
  const controls = {
    competitiveRatingStorageFailuresRemaining: 1,
    invalidCompetitiveRatingAccounts: new Set()
  };
  const harness = await createUc25Harness({
    testControls: controls,
    withExistingRating: false
  });
  const eventService =
    harness.context.competitiveRating.services.competitiveRatingOperationalEventService;
  const originalCreate =
    harness.context.models.playerCompetitiveProfileModel.create.bind(
      harness.context.models.playerCompetitiveProfileModel
    );

  try {
    const storageUnavailable = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'ranked_queue'
      },
      harness.registeredHeaders
    );

    harness.context.models.playerCompetitiveProfileModel.create = (profile) => {
      originalCreate(profile);
      throw {
        code: 'SQLITE_CONSTRAINT_UNIQUE'
      };
    };
    const duplicateSuppressed = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );

    controls.invalidCompetitiveRatingAccounts.add(harness.registeredAccount.accountId);
    const invalidExisting = await postCompetitiveRatingEnsure(
      harness.app,
      {
        requestedContext: 'competitive_profile'
      },
      harness.registeredHeaders
    );

    eventService.recordEvent({
      accountId: harness.registeredAccount.accountId,
      correlationRequestId: 'manual-redaction-check',
      eventType: 'creation_temporarily_unavailable',
      metadata: {
        nested: {
          safe: 'keep-me',
          token: 'remove-me'
        },
        password: 'remove-me',
        samples: ['keep', { hash: 'remove-me', value: 3 }]
      },
      sourceContext: 'competitive_profile'
    });

    const events = eventService.listEvents();
    const eventTypes = new Set(events.map((event) => event.eventType));
    const manualEvent = events.find(
      (event) => event.correlationRequestId === 'manual-redaction-check'
    );

    assert.equal(storageUnavailable.status, 503);
    assert.equal(duplicateSuppressed.status, 200);
    assert.equal(invalidExisting.status, 503);

    assert.equal(eventTypes.has('creation_temporarily_unavailable'), true);
    assert.equal(eventTypes.has('duplicate_init_suppressed'), true);
    assert.equal(eventTypes.has('existing_rating_invalid'), true);

    assert.equal(Object.hasOwn(manualEvent.metadata, 'password'), false);
    assert.equal(Object.hasOwn(manualEvent.metadata.nested, 'token'), false);
    assert.equal(manualEvent.metadata.nested.safe, 'keep-me');
    assert.equal(manualEvent.metadata.samples[0], 'keep');
    assert.equal(Object.hasOwn(manualEvent.metadata.samples[1], 'hash'), false);
    assert.equal(manualEvent.metadata.samples[1].value, 3);
  } finally {
    harness.context.models.playerCompetitiveProfileModel.create = originalCreate;
    await harness.close();
  }
});
