/* Purpose: Validate guest sessions can enter ranked and other enabled gameplay modes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('guest sessions can enter ranked mode and expose all enabled gameplay modes', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });
    const session = context.services.guestSessionManager.findSession(response.body.guestSessionId);

    assert.equal(response.status, 201);
    assert.deepEqual(session.modeAccess, ['casual', 'ranked', 'practice', 'private_lobby']);
    assert.equal(session.preferredMode, 'ranked');
  } finally {
    await server.close();
  }
});
