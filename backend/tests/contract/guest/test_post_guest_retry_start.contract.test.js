/* Purpose: Verify the retry-start contract for success, retry failure, and terminated-session responses. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
  postGuestRetryStart,
  postGuestSession,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

test('POST /api/guest/sessions/:guestSessionId/retry-start returns 200 on retry success', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });
    const retryResponse = await postGuestRetryStart(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    assert.equal(retryResponse.status, 200);
    assert.equal(retryResponse.body.guestSessionId, startResponse.body.guestSessionId);
    assert.equal(retryResponse.body.gameStatus, 'active');
  } finally {
    await server.close();
  }
});

test('POST /api/guest/sessions/:guestSessionId/retry-start returns 503 when the single retry fails', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1,
      retryGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl, {
      mode: 'practice'
    });
    const retryResponse = await postGuestRetryStart(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    assert.equal(retryResponse.status, 503);
    assert.equal(retryResponse.body.errorCode, 'GAME_START_FAILED');
    assert.equal(retryResponse.body.retryable, false);
  } finally {
    await server.close();
  }
});

test('POST /api/guest/sessions/:guestSessionId/retry-start returns 410 after session termination or expiry', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app } = createTestApp({
    now: () => clock.now(),
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl);
    clock.advanceByMilliseconds(181000);

    const expiredRetryResponse = await postGuestRetryStart(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );
    assert.equal(expiredRetryResponse.status, 410);
    assert.equal(expiredRetryResponse.body.errorCode, 'GUEST_SESSION_TERMINATED');
    assert.equal(expiredRetryResponse.body.requiresNewGuestStart, true);

    const successStart = await postGuestSession(server.baseUrl);
    await deleteGuestSession(
      server.baseUrl,
      successStart.body.guestSessionId,
      guestHeaders(successStart.body.guestSessionId)
    );

    const deletedRetryResponse = await postGuestRetryStart(
      server.baseUrl,
      successStart.body.guestSessionId,
      guestHeaders(successStart.body.guestSessionId)
    );
    assert.equal(deletedRetryResponse.status, 410);
    assert.equal(deletedRetryResponse.body.requiresNewGuestStart, true);
  } finally {
    await server.close();
  }
});
