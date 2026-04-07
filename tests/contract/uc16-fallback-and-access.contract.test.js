/* Purpose: Verify UC-16 fallback presentation contract behavior, rejected-activation suppression, and admin non-live review boundaries. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupUsageReviewRecords,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 contract: text fallback is delivered when recipient presentation mode requires fallback', async () => {
  const harness = await createUc16Harness();

  try {
    assert.equal(
      harness.control.setPresentationMode(harness.ids.registeredOpponentParticipantId, 'text_fallback'),
      true
    );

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
    assert.match(fallbackEvent.payload.headlineText, /used momentum boost/i);
    assert.equal(typeof fallbackEvent.payload.effectSummary, 'string');
  } finally {
    await harness.close();
  }
});

test('UC-16 contract: rejected activations produce no successful opponent-usage event', async () => {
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

test('UC-16 contract: admin access remains non-live and review-only', async () => {
  const harness = await createUc16Harness();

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

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(
      usageEvents.some((event) => event.payload.recipientParticipantId === 'account:account-uc16-admin'),
      false
    );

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
