/* Purpose: Verify the start guest-session contract for success, creation failure, cooldown, and safe-retry states. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('POST /api/guest/sessions returns the documented 201 success payload', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });

    assert.equal(response.status, 201);
    assert.equal(typeof response.body.guestSessionId, 'string');
    assert.equal(typeof response.body.gameSessionId, 'string');
    assert.equal(response.body.gameStatus, 'active');
    assert.equal(response.body.role, 'guest_user');
    assert.equal(response.body.modeAccess.includes('ranked'), true);
  } finally {
    await server.close();
  }
});

test('POST /api/guest/sessions returns the documented creation failure payload', async () => {
  const { app } = createTestApp({
    testControls: {
      guestCreationFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'contract-create-failure'
    });

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'GUEST_SESSION_UNAVAILABLE');
    assert.equal(response.body.retryable, true);
  } finally {
    await server.close();
  }
});

test('POST /api/guest/sessions returns 429 with retryAfterSeconds when cooldown activates', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app } = createTestApp({
    now: () => clock.now(),
    testControls: {
      guestCreationFailuresRemaining: 3
    }
  });
  const server = await startTestServer(app);

  try {
    const headers = {
      'x-guest-identity-key': 'contract-throttle'
    };

    assert.equal((await postGuestSession(server.baseUrl, {}, headers)).status, 503);
    assert.equal((await postGuestSession(server.baseUrl, {}, headers)).status, 503);

    const throttledResponse = await postGuestSession(server.baseUrl, {}, headers);
    assert.equal(throttledResponse.status, 429);
    assert.equal(throttledResponse.body.errorCode, 'GUEST_SESSION_THROTTLED');
    assert.equal(throttledResponse.body.retryAfterSeconds, 120);
  } finally {
    await server.close();
  }
});

test('POST /api/guest/sessions returns the documented safe-retry state after initial start failure', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'casual'
    });

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'GAME_START_FAILED_INITIAL');
    assert.equal(typeof response.body.guestSessionId, 'string');
    assert.equal(response.body.guestSessionStatus, 'retry_pending');
    assert.equal(response.body.safeRetryState, true);
    assert.deepEqual(response.body.retryWindow, {
      allowedAttempts: 1,
      expiresInSeconds: 180,
      remainingAttempts: 1
    });
  } finally {
    await server.close();
  }
});
