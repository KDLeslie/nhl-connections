/* Purpose: Execute AT-05 acceptance scenarios for UC-05 join realtime match behavior end-to-end on the backend. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession, seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';
import {
  postMatchJoin,
  postPrivateLobbyCreate,
  postPublicLobbyCreate
} from '../helpers/http.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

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

async function seedPublicLobby(app, context, suffix) {
  const hostAccount = await seedRegisteredAccount(context, {
    suffix
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: `${suffix}-session`
  });

  return postPublicLobbyCreate(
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
}

test('AT-05-01 joins a random match successfully with a single slot assignment and synchronized state readiness', async () => {
  const { app, context } = createTestApp();
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-01-guest'
  });
  await seedPublicLobby(app, context, 'at05-01-host');

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-01-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'accepted');
  assert.equal(typeof response.body.matchId, 'string');
  assert.equal(typeof response.body.playerSlotId, 'string');
  assert.equal(['forming', 'active', 'paused'].includes(response.body.matchStatus), true);
});

test('AT-05-02 joins a private lobby successfully with synchronized placement state', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'at05-02-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'at05-02-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-02-guest'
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

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-02-client',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'accepted');
});

test('AT-05-03 rejects an invalid or expired lobby code with a clear rejected outcome', async () => {
  const { app, context } = createTestApp();
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-03-guest'
  });

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-03-client',
      lobbyCode: 'INVALID',
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 400);
  assert.equal(response.body.status, 'rejected');
  assert.equal(response.body.reason, 'invalid_code');
});

test('AT-05-04 recovers from invalid code by retrying with a valid private lobby code', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'at05-04-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'at05-04-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-04-guest'
  });
  const privateLobby = await postPrivateLobbyCreate(
    app,
    {
      settings: {
        matchTimerMinutes: 20,
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        turnTimerSeconds: 45
      }
    },
    registeredHeaders(hostSession.sessionId)
  );

  await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-04-client-invalid',
      lobbyCode: 'INVALID',
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  const recovery = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-04-client-valid',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(recovery.status, 200);
  assert.equal(recovery.body.status, 'accepted');
});

test('AT-05-05 rejects join attempts when the target lobby is full', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'at05-05-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'at05-05-host-session'
  });
  const guestOne = seedGuestSession(context, {
    guestSessionId: 'at05-05-guest-1'
  });
  const guestTwo = seedGuestSession(context, {
    guestSessionId: 'at05-05-guest-2'
  });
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
      clientSessionId: 'at05-05-fill',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guestOne.guestSessionId)
  );
  const fullResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-05-full',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(guestTwo.guestSessionId)
  );

  assert.equal(fullResponse.status, 409);
  assert.equal(fullResponse.body.reason, 'lobby_full');
});

test('AT-05-06 returns connection_failed when realtime setup cannot be completed during join', async () => {
  const { app, context } = createTestApp({
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-06-guest'
  });
  const seeded = await seedPublicLobby(app, context, 'at05-06-host');

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-06-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 400);
  assert.equal(response.body.reason, 'connection_failed');
  const lobby = context.lobby.services.lobbyRepository.getLobby(
    seeded.body.assignment.lobbyId
  );
  assert.equal(lobby.participants.filter((participant) => !participant.removedAt).length, 1);
});

test('AT-05-07 succeeds on retry after an initial realtime connection failure', async () => {
  const { app, context } = createTestApp({
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-07-guest'
  });
  await seedPublicLobby(app, context, 'at05-07-host');

  await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-07-client-first',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  const retry = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-07-client-retry',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(retry.status, 200);
  assert.equal(retry.body.status, 'accepted');
});

test('AT-05-08 reports timeout when no suitable random match is found', async () => {
  const { app, context } = createTestApp();
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-08-guest'
  });

  const timeout = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-08-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(timeout.status, 400);
  assert.equal(timeout.body.reason, 'timeout');
});

test('AT-05-09 supports continue-search retry by succeeding once a compatible random match appears', async () => {
  const fakeClock = createFakeClock('2026-03-16T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: fakeClock.now
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-09-guest'
  });

  const firstAttempt = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-09-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  assert.equal(firstAttempt.status, 400);
  assert.equal(firstAttempt.body.reason, 'timeout');

  fakeClock.advanceByMilliseconds(31_000);
  await seedPublicLobby(app, context, 'at05-09-host');

  const retry = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-09-client',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  assert.equal(retry.status, 200);
  assert.equal(retry.body.status, 'accepted');
});

test('AT-05-10 rejects late join attempts for in-progress matches that disallow late join', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'at05-10-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'at05-10-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'at05-10-guest'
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

  context.lobby.services.lobbyRepository.updateLobby(
    privateLobby.body.lobbyId,
    (lobby) => ({
      ...lobby,
      allowLateJoin: false,
      matchStartedAt: '2026-03-16T12:00:00.000Z',
      status: 'active'
    })
  );

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'at05-10-client',
      lobbyCode: privateLobby.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 409);
  assert.equal(response.body.reason, 'late_join_disallowed');
});
