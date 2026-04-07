/* Purpose: Verify UC-15 partial-effect payload and fallback-recovery contract behavior for malformed feedback rendering. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupFeedbackRecover
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 contract: partial-effect payload distinguishes applied and unapplied details', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          appliedEffects: ['Turn lock applied to the target.'],
          constraintReason: 'target_already_under_secondary_limit',
          forcePartialEffect: true,
          participantId: harness.ids.affectedParticipantId,
          unappliedEffects: ['Secondary action suppression was skipped.']
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const events = harness.control
      .getFeedbackEvents()
      .filter((event) => event.eventType === 'powerup_feedback');
    const initiatorEvent = events.find(
      (event) => event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
    );

    assert.equal(initiatorEvent.payload.outcomeType, 'partial_effect');
    assert.deepEqual(initiatorEvent.payload.partialEffect.appliedEffects, [
      'Turn lock applied to the target.'
    ]);
    assert.deepEqual(initiatorEvent.payload.partialEffect.unappliedEffects, [
      'Secondary action suppression was skipped.'
    ]);
  } finally {
    await harness.close();
  }
});

test('UC-15 contract: fallback recovery returns corrected authoritative summary and validates failure reason', async () => {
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

    const feedbackEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    const recover = await postMatchPowerupFeedbackRecover(
      harness.app,
      harness.ids.matchId,
      feedbackEvent.payload.feedbackOutcomeId,
      {
        failureReason: 'malformed_payload'
      },
      harness.headers.initiator
    );
    assert.equal(recover.status, 200);
    assert.equal(recover.body.feedbackOutcomeId, feedbackEvent.payload.feedbackOutcomeId);
    assert.equal(recover.body.outcomeType, 'fallback_recovered');
    assert.equal(recover.body.refreshStatus, 'reconciled');
    assert.equal(recover.body.stalePresentationCleared, true);
    assert.match(recover.body.fallbackNoticeText, /latest state was restored/i);

    const recoverAgain = await postMatchPowerupFeedbackRecover(
      harness.app,
      harness.ids.matchId,
      feedbackEvent.payload.feedbackOutcomeId,
      {
        failureReason: 'malformed_payload'
      },
      harness.headers.initiator
    );
    assert.equal(recoverAgain.status, 200);
    assert.equal(recoverAgain.body.feedbackOutcomeId, feedbackEvent.payload.feedbackOutcomeId);

    const invalidFailureReason = await postMatchPowerupFeedbackRecover(
      harness.app,
      harness.ids.matchId,
      feedbackEvent.payload.feedbackOutcomeId,
      {
        failureReason: 'broken_payload'
      },
      harness.headers.initiator
    );
    assert.equal(invalidFailureReason.status, 400);
  } finally {
    await harness.close();
  }
});
