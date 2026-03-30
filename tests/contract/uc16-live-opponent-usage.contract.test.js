/* Purpose: Verify UC-16 live opponent usage contract behavior for recipient targeting, ordering, nondisclosure, and review access. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupUsageReviewRecords,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 contract: successful opponent usage is delivered to every non-activating participant and review records follow access rules', async () => {
  const harness = await createUc16Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestOpponentParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);
    assert.equal(activation.body.outcome, 'consumed');

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(usageEvents.length, 2);
    for (const event of usageEvents) {
      assert.equal(event.payload.matchId, harness.ids.matchId);
      assert.equal(event.payload.initiatingParticipantId, harness.ids.initiatorParticipantId);
      assert.equal(event.payload.sequenceNumber, 1);
      assert.match(event.payload.headlineText, /target lock/i);
      assert.doesNotMatch(event.payload.effectSummary, /remaining\s+\w*\s*\d+/i);
      assert.notEqual(event.payload.recipientParticipantId, harness.ids.initiatorParticipantId);
    }

    const reviewAsParticipant = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(reviewAsParticipant.status, 200);
    assert.equal(reviewAsParticipant.body.entries.length, 1);
    assert.equal(reviewAsParticipant.body.entries[0].sequenceNumber, 1);

    const reviewAsAdmin = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminReview
    );
    assert.equal(reviewAsAdmin.status, 200);
    assert.equal(reviewAsAdmin.body.entries.length, 1);

    const reviewAsOutsider = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.outsider
    );
    assert.equal(reviewAsOutsider.status, 403);

    const reviewAsAdminWithoutMode = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminWithoutReviewMode
    );
    assert.equal(reviewAsAdminWithoutMode.status, 403);
  } finally {
    await harness.close();
  }
});

test('UC-16 contract: rapid-sequence successful uses remain separate and ordered by sequenceNumber', async () => {
  const harness = await createUc16Harness();

  try {
    const first = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(2);
    const second = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.registeredOpponentParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(usageEvents.length, 4);
    const recipientEvents = usageEvents.filter(
      (event) => event.payload.recipientParticipantId === harness.ids.registeredOpponentParticipantId
    );

    assert.equal(recipientEvents.length, 2);
    assert.deepEqual(
      recipientEvents.map((event) => event.payload.sequenceNumber),
      [1, 2]
    );

    const review = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(review.status, 200);
    assert.equal(review.body.entries.length, 2);
    assert.deepEqual(
      review.body.entries.map((entry) => entry.sequenceNumber),
      [1, 2]
    );
    assert.notEqual(review.body.entries[0].usageOutcomeId, review.body.entries[1].usageOutcomeId);
  } finally {
    await harness.close();
  }
});
