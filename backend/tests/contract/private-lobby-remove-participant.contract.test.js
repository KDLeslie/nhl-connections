/* Purpose: Verify participant removal honors the documented no-body success contract for UC-17. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePrivateLobbyParticipant,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('participant removal returns 204 with an empty body after host moderation', async () => {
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
      participantId: 'participant-invitee',
      playerLabel: 'Invited Friend',
      role: 'invited'
    });
    const response = await deletePrivateLobbyParticipant(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      participant.participantId,
      harness.hostHeaders
    );

    assert.equal(response.status, 204);
    assert.deepEqual(response.body, {});
  } finally {
    await harness.close();
  }
});
