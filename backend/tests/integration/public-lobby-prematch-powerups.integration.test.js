/* Purpose: Verify public-lobby participants can use UC-12 pre-match loadouts with three slots before match start. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerups,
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

test('public-lobby confirmed loadouts are carried into match powerup availability at game start', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const preferences = {
      region: 'ca-central',
      settings: {
        maxPlayers: 3,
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

    const matchId = createResponse.body.assignment.lobbyId;
    const hostParticipantId = createResponse.body.assignment.participantId;

    const hostSave = await putPrematchPowerupLoadout(
      harness.server.baseUrl,
      matchId,
      {
        selectedPowerupIds: ['skip', 'block']
      },
      harness.registeredHeaders
    );
    assert.equal(hostSave.status, 200);

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences
      },
      harness.guestHeaders
    );
    assert.equal(joinResponse.status, 200);
    assert.equal(joinResponse.body.assignment.lobbyId, matchId);
    const guestParticipantId = joinResponse.body.assignment.participantId;

    const guestSave = await putPrematchPowerupLoadout(
      harness.server.baseUrl,
      matchId,
      {
        selectedPowerupIds: ['add_time']
      },
      harness.guestHeaders
    );
    assert.equal(guestSave.status, 200);

    harness.clock.advanceByMilliseconds(21_000);
    harness.context.lobby.services.joinAttemptService.synchronizePublicLobbyLifecycle({
      lobbyId: matchId
    });

    const runtimeMatch = harness.context.validation.services.matchRuntimeService.getMatch(matchId);
    assert.equal(runtimeMatch?.status, 'active');

    const hostPowerups = await getMatchPowerups(
      harness.server.baseUrl,
      matchId,
      {
        ...harness.registeredHeaders,
        'x-match-participant-id': hostParticipantId
      }
    );
    assert.equal(hostPowerups.status, 200);
    assert.deepEqual(
      hostPowerups.body.powerups.map((powerup) => powerup.powerupId).sort(),
      ['block', 'skip']
    );

    const guestPowerups = await getMatchPowerups(
      harness.server.baseUrl,
      matchId,
      {
        ...harness.guestHeaders,
        'x-match-participant-id': guestParticipantId
      }
    );
    assert.equal(guestPowerups.status, 200);
    assert.deepEqual(
      guestPowerups.body.powerups.map((powerup) => powerup.powerupId),
      ['add_time']
    );
  } finally {
    await harness.close();
  }
});
