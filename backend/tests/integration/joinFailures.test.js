/* Purpose: Validate UC-05 failure paths for invalid code, full lobby, timeout, late-join denial, connection failure, and duplicate conflicts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import {
  postMatchJoin,
  postPrivateLobbyCreate,
  postPublicLobbyCreate
} from '../helpers/http.js';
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

test('join flow rejects invalid private codes, full lobbies, timeout, and late join disallowed outcomes', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-failure-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-failure-host-session'
  });
  const guestOne = seedGuestSession(context, {
    guestSessionId: 'uc05-failure-guest-1'
  });
  const guestTwo = seedGuestSession(context, {
    guestSessionId: 'uc05-failure-guest-2'
  });

  const invalidCode = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-invalid-code',
      lobbyCode: 'short',
      matchType: 'private'
    },
    guestHeaders(guestOne.guestSessionId)
  );
  assert.equal(invalidCode.status, 400);
  assert.equal(invalidCode.body.reason, 'invalid_code');

  const privateLobby = await postPrivateLobbyCreate(
    app,
    {
      settings: {
        matchTimerMinutes: 15,
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        turnTimerSeconds: 45
      }
    },
    registeredHeaders(hostSession.sessionId)
  );

  await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-full-fill',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guestOne.guestSessionId)
  );
  const fullLobby = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-full-lobby',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guestTwo.guestSessionId)
  );
  assert.equal(fullLobby.status, 409);
  assert.equal(fullLobby.body.reason, 'lobby_full');

  const timeout = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-timeout',
      matchType: 'random'
    },
    guestHeaders(guestTwo.guestSessionId)
  );
  assert.equal(timeout.status, 400);
  assert.equal(timeout.body.reason, 'timeout');

  context.lobby.services.lobbyRepository.updateLobby(
    privateLobby.body.lobbyId,
    (lobby) => ({
      ...lobby,
      allowLateJoin: false,
      matchStartedAt: '2026-03-16T12:00:00.000Z'
    })
  );
  const lateJoin = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-late-join',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guestTwo.guestSessionId)
  );
  assert.equal(lateJoin.status, 409);
  assert.equal(lateJoin.body.reason, 'late_join_disallowed');
});

test('join flow returns connection_failed when realtime setup fails and preserves no duplicate slot assignment', async () => {
  const { app, context } = createTestApp({
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-connection-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-connection-host-session'
  });
  const guest = seedGuestSession(context, {
    guestSessionId: 'uc05-connection-guest'
  });

  const createPublic = await postPublicLobbyCreate(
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

  const failedJoin = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-connection-fail',
      matchType: 'random'
    },
    guestHeaders(guest.guestSessionId)
  );
  assert.equal(failedJoin.status, 400);
  assert.equal(failedJoin.body.reason, 'connection_failed');

  const lobbyAfterFailure = context.lobby.services.lobbyRepository.getLobby(
    createPublic.body.assignment.lobbyId
  );
  const activeParticipants = lobbyAfterFailure.participants.filter((participant) => !participant.removedAt);
  assert.equal(activeParticipants.length, 1);

  const successfulRetry = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-connection-retry',
      matchType: 'random'
    },
    guestHeaders(guest.guestSessionId)
  );
  assert.equal(successfulRetry.status, 200);
});

test('join flow rejects duplicate client session ids when payloads conflict', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-duplicate-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-duplicate-host-session'
  });
  const guest = seedGuestSession(context, {
    guestSessionId: 'uc05-duplicate-guest'
  });

  const privateLobby = await postPrivateLobbyCreate(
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

  const first = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-duplicate-client',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guest.guestSessionId)
  );
  assert.equal(first.status, 200);

  const conflicting = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-duplicate-client',
      matchType: 'random'
    },
    guestHeaders(guest.guestSessionId)
  );
  assert.equal(conflicting.status, 409);
  assert.equal(conflicting.body.reason, 'duplicate_request');
});
