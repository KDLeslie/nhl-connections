/* Purpose: Verify the UC-18 join-public-lobby endpoint returns the documented success and no-lobby payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPublicLobbyJoin } from '../helpers/http.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('public-lobby join returns the documented assignment payload for a compatible lobby', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-CONTRACT',
      participants: [
        harness.seedParticipant({
          displayName: 'Existing Skater',
          participantId: 'participant-existing'
        })
      ],
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const response = await postPublicLobbyJoin(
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
        ...harness.registeredHeaders,
        'Idempotency-Key': 'public-lobby-contract-1'
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.result, 'assigned');
    assert.equal(typeof response.body.assignment.assignmentId, 'string');
    assert.equal(response.body.assignment.lobbyId, 'PUBLIC-CONTRACT');
    assert.equal(typeof response.body.assignment.participantId, 'string');
    assert.equal(typeof response.body.assignment.connectToken, 'string');
    assert.equal(response.body.assignment.idempotencyWindowSeconds, 30);
    assert.equal(response.body.assignment.stateSnapshot.lobbyId, 'PUBLIC-CONTRACT');
    assert.equal(response.body.assignment.stateSnapshot.settings.maxPlayers, 4);
    assert.equal(response.body.assignment.stateSnapshot.settings.powerupSlotsPerPlayer, 3);
    assert.equal(response.body.assignment.stateSnapshot.settings.timerRules, 'standard');
    assert.deepEqual(
      response.body.assignment.stateSnapshot.settings.ruleVariants,
      ['captains_pick']
    );
    assert.equal(Array.isArray(response.body.assignment.stateSnapshot.participants), true);
    assert.equal(typeof response.body.assignment.stateSnapshot.readyStatus, 'object');
    assert.equal(typeof response.body.assignment.stateSnapshot.capturedAt, 'string');
  } finally {
    await harness.close();
  }
});

test('public-lobby join returns the documented no-lobby payload when matchmaking has no compatible lobby', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const response = await postPublicLobbyJoin(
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

    assert.equal(response.status, 200);
    assert.equal(response.body.result, 'no_lobby');
    assert.equal(response.body.message, 'No compatible public lobby is available right now.');
    assert.deepEqual(response.body.options, [
      'continue_search',
      'create_new_lobby',
      'return_main_menu'
    ]);
  } finally {
    await harness.close();
  }
});
