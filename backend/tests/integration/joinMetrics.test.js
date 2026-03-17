/* Purpose: Verify UC-05 join performance thresholds and duplicate-slot safeguards for SC-001 through SC-004. */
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

test('join metrics stay within SC-001..SC-004 thresholds for success, failures, and duplicate submissions', async () => {
  const { app, context } = createTestApp();
  const hostAccount = await seedRegisteredAccount(context, {
    suffix: 'uc05-metrics-host'
  });
  const hostSession = seedSession(context, {
    accountId: hostAccount.accountId,
    sessionId: 'uc05-metrics-host-session'
  });
  const joiningGuest = seedGuestSession(context, {
    guestSessionId: 'uc05-metrics-guest'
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

  const successStart = Date.now();
  const success = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-metrics-success',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  const successLatencyMs = Date.now() - successStart;

  const failureStart = Date.now();
  const invalidCodeFailure = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-metrics-invalid-code',
      lobbyCode: 'short',
      matchType: 'private'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );
  const failureLatencyMs = Date.now() - failureStart;

  const duplicateReplay = await postMatchJoin(
    app,
    {
      clientSessionId: 'uc05-metrics-success',
      matchType: 'random'
    },
    guestHeaders(joiningGuest.guestSessionId)
  );

  assert.equal(success.status, 200);
  assert.equal(invalidCodeFailure.status, 400);
  assert.equal(duplicateReplay.status, 200);
  assert.equal(success.body.playerSlotId, duplicateReplay.body.playerSlotId);
  assert.equal(successLatencyMs < 10_000, true);
  assert.equal(failureLatencyMs < 3_000, true);
});
