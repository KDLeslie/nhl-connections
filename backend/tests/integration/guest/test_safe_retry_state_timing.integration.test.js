/* Purpose: Validate NFR-001 by asserting safe retry state is returned within five seconds of failure detection. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postGuestSession, startTestServer } from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('safe retry state is prepared within five seconds after initial game-start failure detection', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      afterGuestStartFailure() {
        clock.advanceByMilliseconds(4000);
      },
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl);
    const session = context.services.guestSessionManager.findSession(response.body.guestSessionId);
    const retryOpenedAt = new Date(session.retryWindowOpenedAt).getTime();
    const safeRetryReadyAt = new Date(session.safeRetryStateReadyAt).getTime();

    assert.equal(response.status, 503);
    assert.equal(response.body.safeRetryState, true);
    assert.equal(safeRetryReadyAt - retryOpenedAt <= 5000, true);
  } finally {
    await server.close();
  }
});
