/* Purpose: Verify invite-link joins persist private-lobby participants and replay cleanly for the same guest. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession } from '../helpers/auth-fixtures.js';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby invite join stores a guest participant once and reuses the same participant on retry', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const guestSession = seedGuestSession(harness.context, {
      guestSessionId: 'guest-private-join-repeat',
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby'
    });
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          matchTimerMinutes: 20,
          maxPlayers: 4,
          ruleVariants: ['team_shuffle'],
          turnTimerSeconds: 60
        }
      },
      harness.hostHeaders
    );

    await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    const joinHeaders = {
      'x-guest-session-id': guestSession.guestSessionId,
      'x-player-role': 'guest_user'
    };
    const firstJoinResponse = await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      joinHeaders
    );
    const replayJoinResponse = await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      joinHeaders
    );
    const lobby = harness.context.lobby.services.lobbyRepository.getLobby(createResponse.body.lobbyId);

    assert.equal(firstJoinResponse.status, 200);
    assert.equal(replayJoinResponse.status, 200);
    assert.equal(replayJoinResponse.body.participantId, firstJoinResponse.body.participantId);
    assert.equal(lobby.participants.filter((participant) => !participant.removedAt).length, 2);
  } finally {
    await harness.close();
  }
});
