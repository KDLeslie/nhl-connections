/* Purpose: Verify invited participants can leave a private lobby and the host can stop hosting cleanly. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession } from '../helpers/auth-fixtures.js';
import {
  deletePrivateLobby,
  deletePrivateLobbyParticipant,
  getPrivateLobbyState,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('an invited guest can leave a private lobby and the host can later stop hosting it', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const guestSession = seedGuestSession(harness.context, {
      guestSessionId: 'guest-private-self-leave',
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby'
    });
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );

    await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    const joinResponse = await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    );

    const leaveResponse = await deletePrivateLobbyParticipant(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      joinResponse.body.participantId,
      {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    const hostStateResponse = await getPrivateLobbyState(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      createResponse.body.hostParticipantId,
      harness.hostHeaders
    );
    const closeResponse = await deletePrivateLobby(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    const closedStateResponse = await getPrivateLobbyState(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      createResponse.body.hostParticipantId,
      harness.hostHeaders
    );

    assert.equal(leaveResponse.status, 204);
    assert.equal(hostStateResponse.status, 200);
    assert.equal(hostStateResponse.body.participants.length, 1);
    assert.equal(closeResponse.status, 204);
    assert.equal(closedStateResponse.status, 409);
    assert.equal(closedStateResponse.body.errorCode, 'LOBBY_EXPIRED');
  } finally {
    await harness.close();
  }
});
