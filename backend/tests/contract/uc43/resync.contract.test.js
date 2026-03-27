/* Purpose: Verify the UC-43 resync endpoint returns the current authoritative snapshot before in-sync. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('resync responses include the authoritative snapshot and in-sync status fields', async () => {
  const harness = await createUc43Harness();

  await harness.postAction({
    actionId: 'resync-seed-action',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    }
  }, harness.headers.registered());
  harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
    matchId: harness.matchId,
    participantId: 'participant-guest',
    unsynchronized: true
  });

  const response = await harness.postResync({}, harness.headers.guest());

  assert.equal(response.status, 200);
  assert.equal(response.body.matchId, harness.matchId);
  assert.equal(response.body.resyncRequired, true);
  assert.equal(response.body.clientSyncState, 'in_sync');
  assert.equal(response.body.stateVersion, 1);
  assert.equal(response.body.authoritativeStateSnapshot.turnOwnerParticipantId, 'participant-guest');
});
