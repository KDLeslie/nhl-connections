/* Purpose: Verify UC-05 realtime event contracts for accepted and rejected join flows. */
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

test('successful join publishes match.join.accepted followed by match.state.sync', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-events-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-events-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-events-guest'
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

  const joinResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-events-random',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(joinResponse.status, 200);
  const events = context.joinMatch.realtime.matchChannel.listPublishedEvents(
    `guest:${joiningGuest.guestSessionId}`
  );
  assert.equal(events.length, 2);
  assert.equal(events[0].eventType, 'match.join.accepted');
  assert.equal(events[0].payload.matchId, joinResponse.body.matchId);
  assert.equal(events[1].eventType, 'match.state.sync');
  assert.equal(typeof events[1].payload.sessionStateSnapshot.serverTimestamp, 'string');
});

test('rejected join publishes match.join.rejected with reason and message', async () => {
  const { app, context } = createTestApp();
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-events-rejected-guest'
  });

  const joinResponse = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-events-private-invalid',
      lobbyCode: 'short',
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(joinResponse.status, 400);
  const events = context.joinMatch.realtime.matchChannel.listPublishedEvents(
    `guest:${joiningGuest.guestSessionId}`
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].eventType, 'match.join.rejected');
  assert.equal(events[0].payload.reason, 'invalid_code');
  assert.equal(typeof events[0].payload.message, 'string');
});
