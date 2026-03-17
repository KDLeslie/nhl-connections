/* Purpose: Validate UC-05 random join placement, deduplication replay, and synchronized state integration. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import { postMatchJoin, postPublicLobbyCreate } from '../helpers/http.js';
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

test('random join assigns exactly one slot and replays the same accepted response for duplicate submissions', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-random-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-random-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-random-guest'
  });

  await postPublicLobbyCreate(
    app,
    {
      preferences: {
        region: 'ca-central',
        settings: {
          maxPlayers: 4,
          ruleVariants: [],
          timerRules: 'standard'
        }
      }
    },
    registeredHeaders(hostSession.sessionId)
  );

  const firstResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-random-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  const replayResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-random-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(firstResponse.status, 200);
  assert.equal(replayResponse.status, 200);
  assert.equal(firstResponse.body.playerSlotId, replayResponse.body.playerSlotId);
  assert.equal(firstResponse.body.matchId, replayResponse.body.matchId);
  assert.equal(firstResponse.body.sessionType, 'guest');

  const lobby = context.lobby.services.lobbyRepository.getLobby(firstResponse.body.matchId);
  const activeParticipants = lobby.participants.filter((participant) => !participant.removedAt);
  assert.equal(activeParticipants.length, 2);
});
