/* Purpose: Validate guest gameplay start preserves server-authoritative validation and deterministic resync metadata. */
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

test('guest multiplayer entry records server-authoritative and deterministic resync metadata', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });
    const activeGame = context.services.guestRealtimeIntegrityService.listGameSessions()[0];

    assert.equal(response.status, 201);
    assert.equal(activeGame.validationAuthority, 'server_authoritative');
    assert.equal(activeGame.disconnectPolicy, 'deterministic_resync');

    await deleteGuestSession(
      server.baseUrl,
      response.body.guestSessionId,
      guestHeaders(response.body.guestSessionId)
    );
    assert.equal(
      context.services.guestRealtimeIntegrityService.listIntegrityLog().some(
        (event) => event.status === 'guest_exit'
      ),
      true
    );
  } finally {
    await server.close();
  }
});
