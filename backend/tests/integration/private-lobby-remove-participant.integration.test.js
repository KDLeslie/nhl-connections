/* Purpose: Verify UC-17 host moderation removes invitees before match start and records the removal time. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePrivateLobbyParticipant,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('host can remove an invited participant before match start', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const participant = harness.context.lobby.services.lobbyRepository.addParticipant({
      joinedAt: harness.clock.now().toISOString(),
      lobbyId: createResponse.body.lobbyId,
      participantId: 'participant-friend-1',
      playerLabel: 'Friend One',
      role: 'invited'
    });

    const response = await deletePrivateLobbyParticipant(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      participant.participantId,
      harness.hostHeaders
    );
    const lobby = harness.context.lobby.services.lobbyRepository.getLobby(createResponse.body.lobbyId);
    const removedParticipant = lobby.participants.find(
      (entry) => entry.participantId === participant.participantId
    );

    assert.equal(response.status, 204);
    assert.equal(typeof removedParticipant.removedAt, 'string');
  } finally {
    await harness.close();
  }
});
