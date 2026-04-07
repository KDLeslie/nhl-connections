/* Purpose: Verify UC-15 integration flow for successful feedback delivery, state-only recipients, and authoritative history ordering. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackHistory,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc15Harness } from '../helpers/uc15-test-harness.js';

test('UC-15 integration: successful feedback reaches explicit recipients while state-only recipients receive state updates only', async () => {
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

    const byParticipant = Object.fromEntries(
      feedbackEvents.map((event) => [event.payload.recipientParticipantId, event.payload])
    );

    assert.equal(byParticipant[harness.ids.initiatorParticipantId].deliveryMode, 'explicit_message');
    assert.equal(byParticipant[harness.ids.affectedParticipantId].deliveryMode, 'explicit_message');
    assert.equal(byParticipant[harness.ids.stateOnlyParticipantId].deliveryMode, 'state_only');
    assert.equal(byParticipant[harness.ids.stateOnlyParticipantId].headlineMessage, null);
    assert.equal(byParticipant[harness.ids.stateOnlyParticipantId].effectSummary, null);

    const history = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.entries.length, 1);
    assert.equal(history.body.entries[0].feedbackOutcomeId, byParticipant[harness.ids.initiatorParticipantId].feedbackOutcomeId);
  } finally {
    await harness.close();
  }
});

test('UC-15 integration: close-succession feedback outcomes stay distinguishable and ordered by authoritative version', async () => {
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

    harness.control.advanceMilliseconds(5);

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

    const feedbackSnapshot = harness.control.getFeedbackSnapshot();
    const versionsByOutcomeId = new Map(
      feedbackSnapshot.outcomes.map((outcome) => [outcome.feedbackOutcomeId, outcome.authoritativeStateVersion])
    );

    const firstVersion = versionsByOutcomeId.get(history.body.entries[0].feedbackOutcomeId);
    const secondVersion = versionsByOutcomeId.get(history.body.entries[1].feedbackOutcomeId);

    assert.equal(firstVersion, 1);
    assert.equal(secondVersion, 2);
    assert.notEqual(history.body.entries[0].feedbackOutcomeId, history.body.entries[1].feedbackOutcomeId);
  } finally {
    await harness.close();
  }
});
