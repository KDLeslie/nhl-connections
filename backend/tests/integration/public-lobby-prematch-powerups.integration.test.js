/* Purpose: Verify public-lobby participants can use UC-12 pre-match loadouts with three slots before match start. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  postPublicLobbyCreate,
  postPublicLobbyJoin,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('public-lobby players can access and save pre-match powerups with a three-slot limit', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const preferences = {
      region: 'ca-central',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    };

    const createResponse = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences
      },
      harness.registeredHeaders
    );
    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.result, 'assigned');

    const matchId = createResponse.body.assignment.lobbyId;
    const hostSelection = await getPrematchPowerupSelection(
      harness.server.baseUrl,
      matchId,
      harness.registeredHeaders
    );
    assert.equal(hostSelection.status, 200);
    assert.equal(hostSelection.body.selectionLimit, 3);
    assert.equal(hostSelection.body.setupWindowState, 'open');

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences
      },
      harness.guestHeaders
    );
    assert.equal(joinResponse.status, 200);
    assert.equal(joinResponse.body.result, 'assigned');
    assert.equal(joinResponse.body.assignment.lobbyId, matchId);

    const guestSelection = await getPrematchPowerupSelection(
      harness.server.baseUrl,
      matchId,
      harness.guestHeaders
    );
    assert.equal(guestSelection.status, 200);
    assert.equal(guestSelection.body.selectionLimit, 3);
    assert.equal(guestSelection.body.setupWindowState, 'open');

    const saveResponse = await putPrematchPowerupLoadout(
      harness.server.baseUrl,
      matchId,
      {
        selectedPowerupIds: ['skip', 'skip', 'block']
      },
      harness.guestHeaders
    );
    assert.equal(saveResponse.status, 200);
    assert.equal(saveResponse.body.saveStatus, 'confirmed');
    assert.equal(saveResponse.body.selectionCount, 3);
    assert.deepEqual(saveResponse.body.selectedPowerupIds, [
      'skip',
      'skip',
      'block'
    ]);
  } finally {
    await harness.close();
  }
});
