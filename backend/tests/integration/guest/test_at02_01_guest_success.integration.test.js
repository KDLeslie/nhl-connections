/* Purpose: Validate AT-02-01 successful guest start, play, and exit behavior end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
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

test('AT-02-01 starts a guest session, enters gameplay, and exits cleanly', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });

    assert.equal(startResponse.status, 201);
    assert.equal(context.services.guestSessionManager.findSession(startResponse.body.guestSessionId).status, 'active');
    assert.equal(
      context.services.guestRealtimeIntegrityService.listGameSessions()[0].status,
      'active'
    );

    const exitResponse = await deleteGuestSession(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );
    const endedSession = context.services.guestSessionManager.findSession(
      startResponse.body.guestSessionId
    );

    assert.equal(exitResponse.status, 204);
    assert.equal(endedSession.status, 'terminated');
    assert.equal(endedSession.terminationReason, 'player_exit');
    assert.equal(endedSession.playerState, null);
    assert.equal(endedSession.guestCredentials, null);
  } finally {
    await server.close();
  }
});
