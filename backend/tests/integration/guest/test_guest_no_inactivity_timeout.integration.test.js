/* Purpose: Validate active guest sessions are not auto-terminated by inactivity timeouts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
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

test('active guest sessions remain valid across long idle periods until explicit exit', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now()
  });
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl);
    clock.advanceByMilliseconds(24 * 60 * 60 * 1000);

    const sessionBeforeExit = context.services.guestSessionManager.findSession(
      startResponse.body.guestSessionId
    );
    const exitResponse = await deleteGuestSession(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    assert.equal(sessionBeforeExit.status, 'active');
    assert.equal(exitResponse.status, 204);
  } finally {
    await server.close();
  }
});
