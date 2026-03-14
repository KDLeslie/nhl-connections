/* Purpose: Verify the guest-session delete contract and terminated-session non-reuse behavior. */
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

test('DELETE /api/guest/sessions/:guestSessionId returns 204 on success', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl);
    const response = await deleteGuestSession(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    assert.equal(response.status, 204);
    assert.deepEqual(response.body, {});
  } finally {
    await server.close();
  }
});

test('terminated guest sessions cannot be reused for gameplay access', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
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

    assert.equal(reuseResponse.status, 410);
    assert.equal(reuseResponse.body.errorCode, 'GUEST_SESSION_TERMINATED');
  } finally {
    await server.close();
  }
});
