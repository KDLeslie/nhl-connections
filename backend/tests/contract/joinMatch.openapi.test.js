/* Purpose: Validate UC-05 /api/matches/join request/response behavior against the join OpenAPI contract. */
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

test('join-match returns an accepted payload for random join requests', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-contract-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-contract-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-contract-random-guest'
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

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'contract-random-1',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'accepted');
  assert.equal(typeof response.body.matchId, 'string');
  assert.equal(typeof response.body.playerSlotId, 'string');
  assert.equal(['forming', 'active', 'paused'].includes(response.body.matchStatus), true);
  assert.equal(typeof response.body.realtimeEndpoint, 'string');
});

test('join-match returns a 400 rejected payload for invalid private lobby codes', async () => {
  const { app, context } = createTestApp();
  const guest = seedGuestSession(context, {
    guestSessionId: 'uc05-contract-invalid-code'
  });

  const response = await postMatchJoin(
    app,
    {
      clientSessionId: 'contract-private-invalid',
      lobbyCode: 'short',
      matchType: 'private'
    },
    guestHeaders(guest.guestSessionId)
  );

  assert.equal(response.status, 400);
  assert.equal(response.body.status, 'rejected');
  assert.equal(response.body.reason, 'invalid_code');
  assert.equal(typeof response.body.message, 'string');
});

test('join-match returns a 409 rejected payload when a target lobby is full', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-contract-private-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-contract-private-host-session'
  });
  const firstGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-contract-private-guest-1'
  });
  const secondGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-contract-private-guest-2'
  });

  const createResponse = await postPrivateLobbyCreate(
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
      clientSessionId: 'contract-private-fill',
      lobbyCode: createResponse.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(firstGuest.guestSessionId)
  );

  const fullResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'contract-private-full',
      lobbyCode: createResponse.body.inviteCode,
      matchType: 'private'
    },
    guestHeaders(secondGuest.guestSessionId)
  );

  assert.equal(fullResponse.status, 409);
  assert.equal(fullResponse.body.status, 'rejected');
  assert.equal(fullResponse.body.reason, 'lobby_full');
  assert.equal(typeof fullResponse.body.message, 'string');
});
