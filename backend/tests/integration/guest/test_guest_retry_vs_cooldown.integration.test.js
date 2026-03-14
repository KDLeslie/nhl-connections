/* Purpose: Validate cooldown blocks retry-after-creation-failure until expiry and permits guest start immediately after. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('cooldown blocks guest-session creation until expiry and then allows a new start immediately', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app } = createTestApp({
    now: () => clock.now(),
    testControls: {
      guestCreationFailuresRemaining: 3
    }
  });
  const server = await startTestServer(app);
  const headers = {
    'x-guest-identity-key': 'cooldown-retry'
  };

  try {
    assert.equal((await postGuestSession(server.baseUrl, {}, headers)).status, 503);
    assert.equal((await postGuestSession(server.baseUrl, {}, headers)).status, 503);
    const throttledResponse = await postGuestSession(server.baseUrl, {}, headers);
    assert.equal(throttledResponse.status, 429);

    clock.advanceByMilliseconds(119000);
    const blockedResponse = await postGuestSession(server.baseUrl, {}, headers);
    assert.equal(blockedResponse.status, 429);

    clock.advanceByMilliseconds(1000);
    const successResponse = await postGuestSession(server.baseUrl, {}, headers);
    assert.equal(successResponse.status, 201);
  } finally {
    await server.close();
  }
});
