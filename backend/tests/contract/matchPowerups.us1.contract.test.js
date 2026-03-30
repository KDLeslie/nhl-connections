/* Purpose: Validate UC-14 US1 contract behavior for consumed activations, inventory snapshots, and participant-scope denial semantics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupInventory,
  getMatchPowerups,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('POST /api/matches/:matchId/powerups/activations finalizes consumed outcomes and GET inventory reflects the decrement', async () => {
  const harness = await createUc13Harness();

  try {
    const activationRequestId = 'activation-uc14-consumed-1';
    const activationResponse = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        activationRequestId,
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(activationResponse.status, 200);
    assert.equal(activationResponse.body.activationRequestId, activationRequestId);
    assert.equal(activationResponse.body.outcome, 'consumed');
    assert.equal(activationResponse.body.powerupId, 'powerup-momentum');
    assert.equal(activationResponse.body.remainingUsesAfter, 0);
    assert.equal(typeof activationResponse.body.matchLogEntryId, 'string');
    assert.equal(typeof activationResponse.body.stateVersion, 'number');

    const inventoryResponse = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );

    assert.equal(inventoryResponse.status, 200);
    assert.equal(inventoryResponse.body.matchId, harness.ids.matchId);
    assert.equal(inventoryResponse.body.participantId, harness.ids.registeredParticipantId);
    const consumedInventory = inventoryResponse.body.powerups.find(
      (powerup) => powerup.powerupId === 'powerup-momentum'
    );
    assert.equal(Boolean(consumedInventory), true);
    assert.equal(consumedInventory.remainingUses, 0);
    assert.equal(consumedInventory.lastOutcome, 'consumed');
    assert.equal(typeof consumedInventory.lastUpdatedAt, 'string');
  } finally {
    await harness.close();
  }
});

test('powerup routes deny admin, non-participant, inactive-session, and unauthenticated access', async () => {
  const harness = await createUc13Harness();

  try {
    const adminDenied = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.admin
    );
    const nonParticipantDenied = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.nonParticipant
    );
    const inactiveDenied = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.inactiveRegistered
    );
    const unauthenticatedDenied = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId
    );

    assert.equal(adminDenied.status, 403);
    assert.equal(nonParticipantDenied.status, 403);
    assert.equal(inactiveDenied.status, 401);
    assert.equal(unauthenticatedDenied.status, 401);
  } finally {
    await harness.close();
  }
});

test('powerup routes accept canonical participant ids and reject spoofed participant headers', async () => {
  const harness = await createUc13Harness({
    guestMatchParticipantId: 'participant-uc13-guest',
    registeredMatchParticipantId: 'participant-uc13-registered'
  });

  try {
    const participantAccess = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const spoofedAccess = await getMatchPowerupInventory(
      harness.app,
      harness.ids.matchId,
      harness.headers.nonParticipantSpoofRegisteredParticipant
    );

    assert.equal(participantAccess.status, 200);
    assert.equal(participantAccess.body.participantId, harness.ids.registeredParticipantId);
    assert.equal(spoofedAccess.status, 403);
    assert.equal(spoofedAccess.body.errorCode, 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN');
  } finally {
    await harness.close();
  }
});

test('powerup bootstrap maps private-lobby selected loadout ids into in-match powerup availability', async () => {
  const registeredParticipantId = 'participant-uc13-registered';
  const harness = await createUc13Harness({
    registeredMatchParticipantId: registeredParticipantId,
    runtimeMatchMode: 'private_lobby',
    runtimeSelectedPowerupIdsByParticipant: {
      [registeredParticipantId]: ['skip', 'skip', 'block']
    },
    seedPowerupRuntime: false
  });

  try {
    const response = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.participantId, harness.ids.registeredParticipantId);
    const skipPowerup = response.body.powerups.find((powerup) => powerup.powerupId === 'skip');
    const blockPowerup = response.body.powerups.find((powerup) => powerup.powerupId === 'block');
    assert.equal(Boolean(skipPowerup), true);
    assert.equal(Boolean(blockPowerup), true);
    assert.equal(skipPowerup.displayName, 'Skip');
    assert.equal(skipPowerup.remainingUses, 2);
    assert.equal(skipPowerup.lastOutcome, 'none');
    assert.equal(blockPowerup.displayName, 'Block');
    assert.equal(blockPowerup.remainingUses, 1);
    assert.equal(blockPowerup.requiresTarget, true);
    assert.equal(blockPowerup.timingWindowType, 'custom_powerup_window');
  } finally {
    await harness.close();
  }
});
