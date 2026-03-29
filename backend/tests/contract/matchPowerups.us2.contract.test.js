/* Purpose: Validate UC-13 US2 contract behavior for rejection outcomes and participant-scope denial semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('activation returns rejected_no_uses when the selected powerup is exhausted', async () => {
  const harness = await createUc13Harness();

  try {
    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-empty'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_no_uses');
    assert.equal(response.body.powerupId, 'powerup-empty');
    assert.equal(typeof response.body.message, 'string');
  } finally {
    await harness.close();
  }
});

test('activation returns rejected_timing outside the allowed default timing window', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.setTurnOwner(harness.ids.guestParticipantId, 45000);

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_timing');
    assert.equal(response.body.powerupId, 'powerup-momentum');
    assert.equal(response.body.timingWindowType, 'default_active_turn');
  } finally {
    await harness.close();
  }
});

test('activation returns rejected_target for invalid target payloads and graph-invalid target checks', async () => {
  const harness = await createUc13Harness();

  try {
    const invalidTargetResponse = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: 'participant-not-in-match'
        }
      },
      harness.headers.registeredParticipant
    );
    const graphInvalidResponse = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-graph-lens',
        target: {
          graphValid: false,
          participantId: harness.ids.guestParticipantId
        }
      },
      harness.headers.registeredParticipant
    );

    for (const response of [invalidTargetResponse, graphInvalidResponse]) {
      assert.equal(response.status, 422);
      assert.equal(response.body.outcome, 'rejected_target');
      assert.equal(response.body.targetRequired, true);
    }
  } finally {
    await harness.close();
  }
});

test('activation returns rejected_match_state when the match disallows powerup use', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.setMatchStateAllowsPowerups(false);

    const response = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.outcome, 'rejected_match_state');
  } finally {
    await harness.close();
  }
});
