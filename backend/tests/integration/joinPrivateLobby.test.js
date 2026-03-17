/* Purpose: Validate UC-05 private lobby join integration for valid lobby-code placement and state sync responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { postMatchJoin, postPrivateLobbyCreate } from '../helpers/http.js';
import { createTestApp } from '../helpers/test-app.js';

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

function registeredHeaders(sessionId) {
  return {
    'x-session-id': sessionId
  };
}

test('private join accepts a valid lobby code and returns synchronized placement for guest players', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-private-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-private-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-private-guest'
  });

  const createResponse = await postPrivateLobbyCreate(
    app,
    {
      settings: {
        matchTimerMinutes: 15,
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        turnTimerSeconds: 45
      }
    },
    registeredHeaders(hostSession.sessionId)
  );

  const joinResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-private-client',
      lobbyCode: createResponse.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(joinResponse.status, 200);
  assert.equal(joinResponse.body.status, 'accepted');
  assert.equal(joinResponse.body.sessionType, 'guest');
  assert.equal(typeof joinResponse.body.matchId, 'string');
  assert.equal(typeof joinResponse.body.playerSlotId, 'string');

  const lobby = context.lobby.services.lobbyRepository.getLobby(joinResponse.body.matchId);
  const activeParticipants = lobby.participants.filter((participant) => !participant.removedAt);
  assert.equal(activeParticipants.length, 2);
});
