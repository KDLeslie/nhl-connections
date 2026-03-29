/* Purpose: Verify UC-13 US3 integration behavior for reconnect resync, stale suppression, and first-valid conflict handling. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchPowerupActivation,
  postMatchPowerupResync
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('disconnect/reconnect flow resyncs the latest snapshot and conflict-lost requests do not advance state', async () => {
  const harness = await createUc13Harness();

  try {
    harness.control.markGuestDisconnected();

    const acceptedActivation = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );
    assert.equal(acceptedActivation.status, 202);
    assert.equal(harness.control.getSnapshot().stateVersion, 1);

    const resyncResponse = await postMatchPowerupResync(
      harness.app,
      harness.ids.matchId,
      {},
      harness.headers.guestParticipant
    );
    assert.equal(resyncResponse.status, 200);
    assert.equal(resyncResponse.body.stateVersion, 1);
    assert.equal(resyncResponse.body.includesMissedEventReplay, false);

    const firstConflictCandidate = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-priority-burst'
      },
      harness.headers.registeredParticipant
    );
    const secondConflictCandidate = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-priority-burst'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(firstConflictCandidate.status, 202);
    assert.equal(secondConflictCandidate.status, 409);
    assert.equal(secondConflictCandidate.body.outcome, 'rejected_conflict');

    const snapshotAfterConflict = harness.control.getSnapshot();
    assert.equal(snapshotAfterConflict.stateVersion, 2);

    const postConflictResync = await postMatchPowerupResync(
      harness.app,
      harness.ids.matchId,
      {},
      harness.headers.guestParticipant
    );
    assert.equal(postConflictResync.status, 200);
    assert.equal(postConflictResync.body.stateVersion, 2);
  } finally {
    await harness.close();
  }
});
