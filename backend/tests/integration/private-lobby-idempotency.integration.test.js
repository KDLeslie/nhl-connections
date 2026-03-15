/* Purpose: Verify UC-17 handles lobby ID collisions and duplicate create submissions without duplicates. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPrivateLobbyCreate } from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby creation recovers from ID collisions and replays identical idempotent creates', async () => {
  const harness = await createPrivateLobbyHarness({
    testControls: {
      lobbyIdSequence: ['LOBBY777', 'LOBBY777', 'LOBBY778']
    }
  });

  try {
    harness.context.lobby.services.lobbyRepository.seedLobby({
      createdAt: harness.clock.now().toISOString(),
      hostAccountId: 'existing-host',
      hostParticipantId: 'participant-existing-host',
      inviteCode: 'INVITE777',
      inviteExpiresAt: '2026-03-16T18:00:00.000Z',
      inviteLink: 'https://example.test/lobbies/join/INVITE777',
      lobbyId: 'LOBBY777',
      participants: [],
      settings: {
        maxPlayers: 2
      },
      status: 'pending',
      visibility: 'private'
    });

    const firstResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      {
        ...harness.hostHeaders,
        'Idempotency-Key': 'duplicate-create'
      }
    );
    const replayResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      {
        ...harness.hostHeaders,
        'Idempotency-Key': 'duplicate-create'
      }
    );

    assert.equal(firstResponse.status, 201);
    assert.equal(firstResponse.body.lobbyId, 'LOBBY778');
    assert.equal(replayResponse.status, 201);
    assert.equal(replayResponse.body.lobbyId, 'LOBBY778');
    assert.equal(harness.context.lobby.services.lobbyRepository.countLobbies(), 2);
  } finally {
    await harness.close();
  }
});
