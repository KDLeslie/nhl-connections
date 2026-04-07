/* Purpose: Automate AT-15 acceptance scenarios for UC-15 powerup feedback clarity, reconnect restoration, partial effects, and fallback recovery. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackHistory,
  getMatchPowerupFeedbackReconnectSummary,
  postMatchPowerupActivation,
  postMatchPowerupFeedbackRecover
} from '../helpers/http.js';
import { createUc15Harness } from '../../../tests/helpers/uc15-test-harness.js';

test('AT-15-01: successful powerup usage shows clear feedback, updates state, and records history', async () => {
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

    const feedbackEvents = harness.control
      .getFeedbackEvents()
      .filter((event) => event.eventType === 'powerup_feedback');
    assert.equal(feedbackEvents.length, 3);

    const explicitEvent = feedbackEvents.find(
      (event) => event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
    );
    assert.match(explicitEvent.payload.headlineMessage, /target lock/i);
    assert.equal(explicitEvent.payload.affectedView.historyChanged, true);

    const history = await getMatchPowerupFeedbackHistory(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );
    assert.equal(history.status, 200);
    assert.equal(history.body.entries.length, 1);
    assert.equal(history.body.entries[0].feedbackOutcomeId, explicitEvent.payload.feedbackOutcomeId);
  } finally {
    await harness.close();
  }
});

test('AT-15-02: missed real-time feedback is restored via reconnect-time authoritative summary', async () => {
  const harness = await createUc15Harness();

  try {
    harness.control.markInitiatorDisconnected();

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const reconnectSummary = await getMatchPowerupFeedbackReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );

    assert.equal(reconnectSummary.status, 200);
    assert.equal(reconnectSummary.body.summaries.length, 1);
    assert.equal(reconnectSummary.body.summaries[0].authoritativeStateVersion, activation.body.stateVersion);
    assert.equal(typeof reconnectSummary.body.stateSnapshot, 'object');
  } finally {
    await harness.close();
  }
});

test('AT-15-03: partial-effect outcomes explicitly distinguish applied versus unapplied effects', async () => {
  const harness = await createUc15Harness();

  try {
    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          appliedEffects: ['Primary lock applied.'],
          constraintReason: 'overlap_guard',
          forcePartialEffect: true,
          participantId: harness.ids.affectedParticipantId,
          unappliedEffects: ['Secondary lock skipped.']
        }
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const explicitEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    assert.equal(explicitEvent.payload.outcomeType, 'partial_effect');
    assert.deepEqual(explicitEvent.payload.partialEffect.appliedEffects, ['Primary lock applied.']);
    assert.deepEqual(explicitEvent.payload.partialEffect.unappliedEffects, ['Secondary lock skipped.']);
  } finally {
    await harness.close();
  }
});

test('AT-15-04: malformed or incomplete feedback payloads trigger fallback notice and authoritative refresh', async () => {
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

    const explicitEvent = harness.control
      .getFeedbackEvents()
      .find(
        (event) =>
          event.eventType === 'powerup_feedback' &&
          event.payload.recipientParticipantId === harness.ids.initiatorParticipantId
      );

    const recovered = await postMatchPowerupFeedbackRecover(
      harness.app,
      harness.ids.matchId,
      explicitEvent.payload.feedbackOutcomeId,
      {
        failureReason: 'malformed_payload'
      },
      harness.headers.initiator
    );

    assert.equal(recovered.status, 200);
    assert.equal(recovered.body.refreshStatus, 'reconciled');
    assert.equal(recovered.body.stalePresentationCleared, true);
    assert.equal(typeof recovered.body.stateSnapshot, 'object');
    assert.match(recovered.body.fallbackNoticeText, /latest state was restored/i);
  } finally {
    await harness.close();
  }
});
