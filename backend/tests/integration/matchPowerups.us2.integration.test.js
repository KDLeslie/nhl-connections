/* Purpose: Verify UC-13 US2 integration behavior for rejection-without-state-change and corrected-target retry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchPowerupActivation } from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('rejections preserve state version and a corrected target retry can succeed', async () => {
  const harness = await createUc13Harness();

  try {
    const noUses = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-empty'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(noUses.status, 409);
    assert.equal(noUses.body.outcome, 'rejected_no_uses');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);

    harness.control.setTurnOwner(harness.ids.guestParticipantId);
    const timingBlocked = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(timingBlocked.status, 409);
    assert.equal(timingBlocked.body.outcome, 'rejected_timing');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);

    harness.control.setTurnOwner(harness.ids.registeredParticipantId);
    const invalidTarget = await postMatchPowerupActivation(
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
    assert.equal(invalidTarget.status, 422);
    assert.equal(invalidTarget.body.outcome, 'rejected_target');
    assert.equal(harness.control.getSnapshot().stateVersion, 0);

    const correctedTarget = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-target-lock',
        target: {
          participantId: harness.ids.guestParticipantId
        }
      },
      harness.headers.registeredParticipant
    );
    assert.equal(correctedTarget.status, 202);
    assert.equal(correctedTarget.body.outcome, 'accepted');
    assert.equal(harness.control.getSnapshot().stateVersion, 1);

    harness.control.setMatchStateAllowsPowerups(false);
    const matchStateBlocked = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(matchStateBlocked.status, 409);
    assert.equal(matchStateBlocked.body.outcome, 'rejected_match_state');
    assert.equal(harness.control.getSnapshot().stateVersion, 1);
  } finally {
    await harness.close();
  }
});
