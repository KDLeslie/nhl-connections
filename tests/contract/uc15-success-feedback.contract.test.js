/* Purpose: Verify UC-15 live feedback delivery, history contract shape, and participant/admin access semantics. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackHistory,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 contract: live feedback delivery is participant-scoped and history supports approved review access', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.affectedParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);
    assert.equal(activation.body.outcome, 'consumed');

    const feedbackEvents = harness.control
      .getFeedbackEvents()
      .filter((event) => event.eventType === 'powerup_feedback');

    assert.equal(feedbackEvents.length, 3);

    const initiatorEvent = feedbackEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
    );
    assert.equal(initiatorEvent.payload.deliveryMode, 'explicit_message');
    assert.equal(initiatorEvent.payload.recipientMode, 'initiating_player');
    assert.match(initiatorEvent.payload.headlineMessage, /target lock/i);

    const affectedEvent = feedbackEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.affectedParticipantId
    );
    assert.equal(affectedEvent.payload.deliveryMode, 'explicit_message');
    assert.equal(affectedEvent.payload.recipientMode, 'directly_affected_participant');

    const stateOnlyEvent = feedbackEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.stateOnlyParticipantId
    );
    assert.equal(stateOnlyEvent.payload.deliveryMode, 'state_only');
    assert.equal(stateOnlyEvent.payload.recipientMode, 'state_only_participant');
    assert.equal(stateOnlyEvent.payload.headlineMessage, null);
    assert.equal(stateOnlyEvent.payload.effectSummary, null);

    const historyAsParticipant = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(historyAsParticipant.status, 200);
    assert.equal(historyAsParticipant.body.entries.length, 1);
    assert.equal(
      historyAsParticipant.body.entries[0].feedbackOutcomeId,
      initiatorEvent.payload.feedbackOutcomeId
    );

    const historyAsAdmin = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminReview
    );
    assert.equal(historyAsAdmin.status, 200);
    assert.equal(historyAsAdmin.body.entries.length, 1);

    const historyAsOutsider = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.outsider
    );
    assert.equal(historyAsOutsider.status, 403);

    const historyAsAdminWithoutReviewMode = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.adminWithoutReviewMode
    );
    assert.equal(historyAsAdminWithoutReviewMode.status, 403);
  } finally {
    await harness.close();
  }
});

test('UC-15 contract: close-succession outcomes remain ordered and distinguishable in history', async () => {
  const harness = await createUc15Harness();

  try {
    const first = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(1);
    const second = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.affectedParticipantId
        }
      },
      harness.headers.initiator
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    const history = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.entries.length, 2);
    assert.notEqual(history.body.entries[0].feedbackOutcomeId, history.body.entries[1].feedbackOutcomeId);

    const snapshot = harness.control.getFeedbackSnapshot();
    const versionsByOutcomeId = new Map(
      snapshot.outcomes.map((outcome) => [outcome.feedbackOutcomeId, outcome.authoritativeStateVersion])
    );
    assert.equal(versionsByOutcomeId.get(history.body.entries[0].feedbackOutcomeId), 1);
    assert.equal(versionsByOutcomeId.get(history.body.entries[1].feedbackOutcomeId), 2);
  } finally {
    await harness.close();
  }
});
