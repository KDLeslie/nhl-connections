/* Purpose: Validate AT-02-04 retry succeeds after an initial game-start failure within the retry window. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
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

test('AT-02-04 retry succeeds within the guest retry window', async () => {
  const { app, context } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const initialResponse = await postGuestSession(server.baseUrl);
    const retryResponse = await postGuestRetryStart(
      server.baseUrl,
      initialResponse.body.guestSessionId,
      guestHeaders(initialResponse.body.guestSessionId)
    );
    const session = context.services.guestSessionManager.findSession(
      initialResponse.body.guestSessionId
    );

    assert.equal(retryResponse.status, 200);
    assert.equal(session.status, 'active');
    assert.equal(session.retryAttemptCount, 0);
    assert.equal(
      context.services.guestRealtimeIntegrityService.listGameSessions().some(
        (gameSession) => gameSession.status === 'active'
      ),
      true
    );
  } finally {
    await server.close();
  }
});
