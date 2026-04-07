/* Purpose: Verify UC-16 integration behavior for live opponent notices, receiving-view alignment, ordering, and review congruence. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOpponentPowerupUsageReviewRecords,
  postMatchPowerupActivation
} from '../../backend/tests/helpers/http.js';
import { createUc16Harness } from '../helpers/uc16-test-harness.js';

test('UC-16 integration: successful live notice delivery aligns with receiving view and review records', async () => {
  const harness = await createUc16Harness();

  try {
    const activation = await postMatchPowerupActivation(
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

    assert.equal(activation.status, 200);

    const snapshot = harness.control.getOpponentUsageSnapshot();
    assert.equal(snapshot.outcomes.length, 1);
    assert.equal(snapshot.projections.length, 1);
    assert.equal(snapshot.outcomes[0].authoritativeStateVersion, snapshot.projections[0].projectedStateVersion);

    const usageEvents = harness.control
      .getOpponentUsageEvents()
      .filter((event) => event.eventType === 'opponent_powerup_usage');

    assert.equal(usageEvents.length, 2);
    const recipientIds = usageEvents.map((event) => event.payload.recipientParticipantId).sort();
    assert.deepEqual(recipientIds, [
      harness.ids.guestOpponentParticipantId,
      harness.ids.registeredOpponentParticipantId
    ].sort());

    const review = await getOpponentPowerupUsageReviewRecords(
      harness.app,
      harness.ids.matchId,
      harness.headers.initiator
    );

    assert.equal(review.status, 200);
    assert.equal(review.body.entries.length, 1);
    assert.equal(review.body.entries[0].usageOutcomeId, snapshot.outcomes[0].usageOutcomeId);
  } finally {
    await harness.close();
  }
});

test('UC-16 integration: close-successions preserve separate ordered notices for each recipient', async () => {
  const harness = await createUc16Harness();

  try {
    await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.initiator
    );
    harness.control.advanceMilliseconds(3);
    await postMatchPowerupActivation(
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

    const recipientEvents = harness.control
      .getOpponentUsageEvents()
      .filter(
        (event) =>
          event.eventType === 'opponent_powerup_usage' &&
          event.payload.recipientParticipantId === harness.ids.guestOpponentParticipantId
      );

    assert.equal(recipientEvents.length, 2);
    assert.deepEqual(
      recipientEvents.map((event) => event.payload.sequenceNumber),
      [1, 2]
    );
    assert.notEqual(recipientEvents[0].payload.usageOutcomeId, recipientEvents[1].payload.usageOutcomeId);
  } finally {
    await harness.close();
  }
});
