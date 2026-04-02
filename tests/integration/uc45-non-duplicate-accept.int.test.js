/* Purpose: Verify UC-45 acceptance path reserves used players. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('accepted submissions create a reservation record', async () => {
  const harness = await createUc45Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-accept-int',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    const reservations = harness.context.validation.services.usedPlayerReservationStore.listReservations(
      harness.matchId
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.validationStatus, 'accepted');
    assert.equal(reservations.some((entry) => entry.canonicalPlayerId === '8477934'), true);
  } finally {
    await harness.close();
  }
});
