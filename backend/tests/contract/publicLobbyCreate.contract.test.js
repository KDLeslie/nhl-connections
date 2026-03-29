/* Purpose: Verify the UC-18 public-lobby create endpoint returns an assignment payload and a joinable lobby. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePublicLobbyParticipant,
  getPublicLobbyState,
  postPublicLobbyCreate,
  postPublicLobbyJoin
} from '../helpers/http.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../../src/models/publicLobbyErrors.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('public-lobby create returns an assignment payload and makes the lobby discoverable to future joins', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createResponse = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      {
        ...harness.guestHeaders,
        'Idempotency-Key': 'public-lobby-create-contract-1'
      }
    );

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.result, 'assigned');
    assert.equal(typeof createResponse.body.assignment.assignmentId, 'string');
    assert.equal(typeof createResponse.body.assignment.connectToken, 'string');
    assert.equal(createResponse.body.assignment.idempotencyWindowSeconds, 30);
    assert.equal(createResponse.body.assignment.stateSnapshot.participants.length, 1);
    assert.equal(createResponse.body.assignment.stateSnapshot.settings.powerupSlotsPerPlayer, 3);

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(joinResponse.status, 200);
    assert.equal(joinResponse.body.result, 'assigned');
    assert.equal(
      joinResponse.body.assignment.lobbyId,
      createResponse.body.assignment.lobbyId
    );
    assert.equal(joinResponse.body.assignment.stateSnapshot.participants.length, 2);
    assert.equal(joinResponse.body.assignment.stateSnapshot.settings.powerupSlotsPerPlayer, 3);
  } finally {
    await harness.close();
  }
});

test('public-lobby state returns the latest participant list for an assigned player and validates participant identity', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createResponse = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      {
        ...harness.guestHeaders,
        'Idempotency-Key': 'public-lobby-create-contract-state-1'
      }
    );

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(joinResponse.status, 200);

    const stateResponse = await getPublicLobbyState(
      harness.server.baseUrl,
      createResponse.body.assignment.lobbyId,
      {
        participantId: createResponse.body.assignment.participantId
      },
      harness.guestHeaders
    );

    assert.equal(stateResponse.status, 200);
    assert.equal(stateResponse.body.stateSnapshot.lobbyId, createResponse.body.assignment.lobbyId);
    assert.equal(stateResponse.body.stateSnapshot.participants.length, 2);

    const invalidParticipantResponse = await getPublicLobbyState(
      harness.server.baseUrl,
      createResponse.body.assignment.lobbyId,
      {},
      harness.guestHeaders
    );

    assert.equal(invalidParticipantResponse.status, 400);
    assert.equal(invalidParticipantResponse.body.errorCode, 'INVALID_PREFERENCES');
    assert.deepEqual(invalidParticipantResponse.body.fieldErrors, [
      {
        field: 'participantId',
        message: 'participantId is required.',
        reason: 'required'
      }
    ]);
  } finally {
    await harness.close();
  }
});

test('public-lobby participants can leave their assigned lobby and release capacity for the remaining players', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createResponse = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    const joinResponse = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    const leaveResponse = await deletePublicLobbyParticipant(
      harness.server.baseUrl,
      joinResponse.body.assignment.lobbyId,
      joinResponse.body.assignment.participantId,
      harness.registeredHeaders
    );

    assert.equal(leaveResponse.status, 204);

    const refreshedState = await getPublicLobbyState(
      harness.server.baseUrl,
      createResponse.body.assignment.lobbyId,
      {
        participantId: createResponse.body.assignment.participantId
      },
      harness.guestHeaders
    );

    assert.equal(refreshedState.status, 200);
    assert.equal(refreshedState.body.stateSnapshot.participants.length, 1);

    const forbiddenLeave = await deletePublicLobbyParticipant(
      harness.server.baseUrl,
      createResponse.body.assignment.lobbyId,
      createResponse.body.assignment.participantId,
      harness.registeredHeaders
    );

    assert.equal(forbiddenLeave.status, 404);
    assert.equal(forbiddenLeave.body.errorCode, 'LOBBY_NOT_FOUND');
  } finally {
    await harness.close();
  }
});

test('public-lobby create returns the documented error payload when creation fails unexpectedly', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    harness.context.lobby.services.publicLobbyCreateService.createPublicLobby = () => {
      throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, {
        message: 'Unable to create a public lobby right now.'
      });
    };

    const response = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'SERVICE_UNAVAILABLE');
    assert.equal(response.body.message, 'Unable to create a public lobby right now.');
    assert.equal(response.body.retryable, true);
  } finally {
    await harness.close();
  }
});
