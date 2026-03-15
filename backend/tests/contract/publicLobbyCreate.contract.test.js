/* Purpose: Verify the UC-18 public-lobby create endpoint returns an assignment payload and a joinable lobby. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPublicLobbyCreate, postPublicLobbyJoin } from '../helpers/http.js';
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
