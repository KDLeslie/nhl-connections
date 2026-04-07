/* Purpose: Verify UC-16 integration behavior for fallback visibility, rejected-activation silence, and admin non-live review access. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupUsageReviewRecords,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 integration: fallback and rich variants remain materially consistent without exact-count disclosure', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.setPresentationMode(harness.ids.registeredOpponentParticipantId, 'text_fallback');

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

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    const guestEvent = usageEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.guestOpponentParticipantId
    );
    const registeredEvent = usageEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.registeredOpponentParticipantId
    );

    assert.equal(guestEvent.payload.sequenceNumber, registeredEvent.payload.sequenceNumber);
    assert.equal(guestEvent.payload.presentationMode, 'rich_notice');
    assert.equal(registeredEvent.payload.presentationMode, 'text_fallback');
    assert.doesNotMatch(guestEvent.payload.effectSummary, /remaining\s+\w*\s*\d+/i);
    assert.doesNotMatch(registeredEvent.payload.effectSummary, /remaining\s+\w*\s*\d+/i);
  } finally {
    await harness.close();
  }
});

test('UC-16 integration: rejected activation keeps opponent usage silent while admin can review non-live records only', async () => {
  const harness = await createUc16Harness();

  try {
    const consumed = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    assert.equal(consumed.status, 200);

    const beforeRejectedEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage').length;

    const rejected = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: 'account:not-in-match'
        }
      },
      harness.headers.initiator
    );

    assert.equal(rejected.status, 422);

    const afterRejectedEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage').length;
    assert.equal(afterRejectedEvents, beforeRejectedEvents);

    const adminReview = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminReview
    );
    assert.equal(adminReview.status, 200);
    assert.equal(adminReview.body.entries.length, 1);

    const adminWithoutMode = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminWithoutReviewMode
    );
    assert.equal(adminWithoutMode.status, 403);
  } finally {
    await harness.close();
  }
});
