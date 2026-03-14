/* Purpose: Validate AT-02-05 guest exit terminates the session and blocks reuse. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
  postGuestRetryStart,
  postGuestSession,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

test('AT-02-05 exit terminates the guest session and requires a new start before gameplay reuse', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl);
    await deleteGuestSession(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    const reuseResponse = await postGuestRetryStart(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );
    const terminatedSession = context.services.guestSessionManager.findSession(
      startResponse.body.guestSessionId
    );

    assert.equal(reuseResponse.status, 410);
    assert.equal(reuseResponse.body.requiresNewGuestStart, true);
    assert.equal(terminatedSession.status, 'terminated');
  } finally {
    await server.close();
  }
});
