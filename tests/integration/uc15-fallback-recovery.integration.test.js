/* Purpose: Verify UC-15 integration behavior for partial effects, fallback notices, and corrected authoritative recovery details. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupFeedbackRecover
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 integration: partial-effect outcomes keep applied and unapplied messaging explicit', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          appliedEffects: ['Timer slowdown applied.'],
          constraintReason: 'target_lock_overlap',
          forcePartialEffect: true,
          participantId: harness.ids.affectedParticipantId,
          unappliedEffects: ['Action skip was blocked by existing lock.']
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const explicitFeedbackEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    assert.equal(explicitFeedbackEvent.payload.outcomeType, 'partial_effect');
    assert.match(explicitFeedbackEvent.payload.headlineMessage, /partially/i);
    assert.deepEqual(explicitFeedbackEvent.payload.partialEffect.appliedEffects, ['Timer slowdown applied.']);
    assert.deepEqual(explicitFeedbackEvent.payload.partialEffect.unappliedEffects, [
      'Action skip was blocked by existing lock.'
    ]);
  } finally {
    await harness.close();
  }
});

test('UC-15 integration: malformed payload recovery provides fallback notice and corrected summary while clearing stale presentation', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const explicitFeedbackEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    const recover = await postMatchPowerupFeedbackRecover(
      harness.app,
      harness.ids.matchId,
      explicitFeedbackEvent.payload.feedbackOutcomeId,
      {
        failureReason: 'incomplete_payload'
      },
      harness.headers.initiator
    );

    assert.equal(recover.status, 200);
    assert.equal(recover.body.feedbackOutcomeId, explicitFeedbackEvent.payload.feedbackOutcomeId);
    assert.equal(recover.body.refreshStatus, 'reconciled');
    assert.equal(recover.body.stalePresentationCleared, true);
    assert.equal(typeof recover.body.summaryMessage, 'string');
    assert.equal(typeof recover.body.stateSnapshot, 'object');

    const fallbackEvent = harness.control
      .getFeedbackEvents()
      .find((event) => event.eventType === 'powerup_feedback_fallback_recovered');
    assert.equal(Boolean(fallbackEvent), true);
  } finally {
    await harness.close();
  }
});
