/* Purpose: Validate UC-13 US1 contract behavior for powerup listing and accepted activation flows. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerups,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('GET /api/matches/:matchId/powerups returns participant-scoped in-match powerup options', async () => {
  const harness = await createUc13Harness();

  try {
    const registeredResponse = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const guestResponse = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.guestParticipant
    );

    for (const response of [registeredResponse, guestResponse]) {
      assert.equal(response.status, 200);
      assert.equal(response.body.matchId, harness.ids.matchId);
      assert.equal(typeof response.body.participantId, 'string');
      assert.equal(Array.isArray(response.body.powerups), true);
      assert.equal(typeof response.body.matchStateAllowsPowerups, 'boolean');
      assert.equal(typeof response.body.currentTurnOwnerParticipantId, 'string');
      assert.equal(typeof response.body.turnTimerRemainingMs, 'number');
    }

    const registeredPowerupIds = registeredResponse.body.powerups.map((powerup) => powerup.powerupId);
    assert.equal(registeredPowerupIds.includes('powerup-target-lock'), true);
    assert.equal(registeredPowerupIds.includes('powerup-graph-lens'), true);

    const targetedPowerup = registeredResponse.body.powerups.find(
      (powerup) => powerup.powerupId === 'powerup-target-lock'
    );
    assert.equal(targetedPowerup.requiresTarget, true);

    const graphPowerup = registeredResponse.body.powerups.find(
      (powerup) => powerup.powerupId === 'powerup-graph-lens'
    );
    assert.equal(graphPowerup.requiresGraphValidation, true);
  } finally {
    await harness.close();
  }
});

test('POST /api/matches/:matchId/powerups/activations accepts one valid activation and advances state once', async () => {
  const harness = await createUc13Harness();

  try {
    const activationResponse = await postMatchPowerupActivation(
      harness.app,
      harness.ids.matchId,
      {
        powerupId: 'powerup-momentum'
      },
      harness.headers.registeredParticipant
    );

    assert.equal(activationResponse.status, 202);
    assert.equal(activationResponse.body.outcome, 'accepted');
    assert.equal(typeof activationResponse.body.activationRequestId, 'string');
    assert.equal(typeof activationResponse.body.message, 'string');

    const snapshot = harness.control.getSnapshot();
    assert.equal(snapshot.stateVersion, 1);

    const events = harness.control.getGatewayEvents();
    const appliedEvent = events.find((event) => event.eventType === 'powerup_state_applied');
    assert.equal(Boolean(appliedEvent), true);
    assert.equal(appliedEvent.payload.matchId, harness.ids.matchId);
    assert.equal(appliedEvent.payload.stateVersion, 1);
  } finally {
    await harness.close();
  }
});

test('powerup routes deny admin, non-participant, inactive-session, and unauthenticated access', async () => {
  const harness = await createUc13Harness();

  try {
    const adminDenied = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.admin
    );
    const nonParticipantDenied = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.nonParticipant
    );
    const inactiveDenied = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.inactiveRegistered
    );
    const unauthenticatedDenied = await getMatchPowerups(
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
    const participantAccess = await getMatchPowerups(
      harness.app,
      harness.ids.matchId,
      harness.headers.registeredParticipant
    );
    const spoofedAccess = await getMatchPowerups(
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

test('powerup routes bootstrap participant runtime from active match membership when no powerup runtime exists yet', async () => {
  const harness = await createUc13Harness({
    registeredMatchParticipantId: 'participant-uc13-registered',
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
    assert.equal(Array.isArray(response.body.powerups), true);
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
    assert.equal(blockPowerup.displayName, 'Block');
    assert.equal(blockPowerup.remainingUses, 1);
  } finally {
    await harness.close();
  }
});
