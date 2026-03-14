/* Purpose: Validate AT-02-03 initial game-start failure returns a safe retry state and cleans partial runtime state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('AT-02-03 initial game start failure returns safe retry state and cleans partial game state', async () => {
  const { app, context } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {
      mode: 'practice'
    });
    const session = context.services.guestSessionManager.findSession(response.body.guestSessionId);
    const gameSessions = context.services.guestRealtimeIntegrityService.listGameSessions();
    const integrityLog = context.services.guestRealtimeIntegrityService.listIntegrityLog();

    assert.equal(response.status, 503);
    assert.equal(response.body.safeRetryState, true);
    assert.equal(session.status, 'retry_pending');
    assert.equal(gameSessions[0].status, 'ended');
    assert.equal(
      integrityLog.some((event) => event.status === 'cleaned_partial_start'),
      true
    );
  } finally {
    await server.close();
  }
});
