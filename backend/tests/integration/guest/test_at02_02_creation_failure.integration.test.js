/* Purpose: Validate AT-02-02 guest-session creation failure keeps the player outside gameplay with retryable feedback. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('AT-02-02 creation failure returns a retryable error and creates no gameplay state', async () => {
  const { app, context } = createTestApp({
    testControls: {
      guestCreationFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'at-02-02'
    });

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'GUEST_SESSION_UNAVAILABLE');
    assert.equal(response.body.retryable, true);
    assert.equal(context.models.guestSessionModel.countAll(), 0);
    assert.equal(context.services.guestRealtimeIntegrityService.listGameSessions().length, 0);
  } finally {
    await server.close();
  }
});
