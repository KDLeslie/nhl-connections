/* Purpose: Verify invite-link joins return the documented private-lobby payload for guest players. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession } from '../helpers/auth-fixtures.js';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby invite join returns the documented lobby snapshot payload', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const guestSession = seedGuestSession(harness.context, {
      guestSessionId: 'guest-private-join',
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby'
    });
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          matchTimerMinutes: 15,
          maxPlayers: 4,
          ruleVariants: ['captains_pick'],
          turnTimerSeconds: 45
        }
      },
      harness.hostHeaders
    );

    await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    const response = await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    );

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.lobbyId, 'string');
    assert.equal(typeof response.body.participantId, 'string');
    assert.equal(typeof response.body.hostParticipantId, 'string');
    assert.equal(response.body.visibility, 'private');
    assert.equal(response.body.status, 'active');
    assert.equal(response.body.settings.maxPlayers, 4);
    assert.equal(response.body.settings.turnTimerSeconds, 45);
    assert.equal(response.body.settings.matchTimerMinutes, 15);
    assert.deepEqual(response.body.settings.ruleVariants, ['captains_pick']);
    assert.equal(response.body.participants.length, 2);
    assert.equal(response.body.participants[1].role, 'invited');
  } finally {
    await harness.close();
  }
});
