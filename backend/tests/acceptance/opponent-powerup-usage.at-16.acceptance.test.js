/* Purpose: Execute AT-16 acceptance scenarios for UC-16 opponent powerup visibility, reconnect recovery, fallback display, and rejection suppression. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupReconnectSummary,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc16Harness } from '../../../tests/helpers/uc16-test-harness.js';

test('AT-16-01: opponent powerup usage is broadcast and displayed to non-activating players', async () => {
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

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(usageEvents.length, 2);
    assert.equal(
      usageEvents.every((event) => event.payload.initiatingParticipantId === harness.ids.initiatorParticipantId),
      true
    );
    assert.equal(
      usageEvents.every((event) => typeof event.payload.effectSummary === 'string'),
      true
    );
  } finally {
    await harness.close();
  }
});

test('AT-16-02: temporarily disconnected receiver regains missed opponent usage on reconnect', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.markParticipantDisconnected(harness.ids.registeredOpponentParticipantId);

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    harness.control.markParticipantConnected(harness.ids.registeredOpponentParticipantId);

    const reconnect = await getOpponentPowerupReconnectSummary(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredOpponent
    );

    assert.equal(reconnect.status, 200);
    assert.equal(reconnect.body.summaries.length, 1);
    assert.match(reconnect.body.summaries[0].summaryMessage, /used/i);
  } finally {
    await harness.close();
  }
});

test('AT-16-03: text fallback appears when rich rendering is unavailable for a receiving client', async () => {
  const harness = await createUc16Harness();

  try {
    harness.control.setPresentationMode(harness.ids.registeredOpponentParticipantId, 'text_fallback');

    const activation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );

    assert.equal(activation.status, 200);

    const fallbackEvent = harness.control
      .getOpponentUsageEvents()
      .find(
        (event) =>
          event.eventType === 'opponent_powerup_usage' &&
          event.payload.recipientParticipantId === harness.ids.registeredOpponentParticipantId
      );

    assert.equal(fallbackEvent.payload.presentationMode, 'text_fallback');
    assert.equal(typeof fallbackEvent.payload.headlineText, 'string');
    assert.equal(typeof fallbackEvent.payload.effectSummary, 'string');
  } finally {
    await harness.close();
  }
});

test('AT-16-04: no successful opponent usage event is emitted when activation is rejected', async () => {
  const harness = await createUc16Harness();

  try {
    const beforeEvents = harness.control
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

    const afterEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage').length;

    assert.equal(afterEvents, beforeEvents);
  } finally {
    await harness.close();
  }
});
