/* Purpose: Validate UC-13 US3 contract behavior for resync snapshot semantics and rejected-conflict outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupResync
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('POST /api/matches/:matchId/powerups/resync returns latest-authoritative snapshot only', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.markGuestDisconnected();
    const accepted = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    const resync = await postMatchPowerupResync(
      harness.app,
      harness.ids.matchId,
      {},
      harness.headers.guestParticipant
    );

    assert.equal(accepted.status, 202);
    assert.equal(resync.status, 200);
    assert.equal(resync.body.resyncSource, 'latest_authoritative_snapshot');
    assert.equal(resync.body.includesMissedEventReplay, false);
    assert.equal(resync.body.stateVersion, 1);
    assert.equal(resync.body.matchId, harness.ids.matchId);
  } finally {
    await harness.close();
  }
});

test('conflicting requests return rejected_conflict with first_valid_server_received reason', async () => {
  const harness = await createUc13Harness();

  try {
    const firstRequest = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-priority-burst'
      },
      harness.headers.registeredParticipant
    );
    const secondRequest = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-priority-burst'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(firstRequest.status, 202);
    assert.equal(secondRequest.status, 409);
    assert.equal(secondRequest.body.outcome, 'rejected_conflict');
    assert.equal(secondRequest.body.reason, 'first_valid_server_received');
  } finally {
    await harness.close();
  }
});
