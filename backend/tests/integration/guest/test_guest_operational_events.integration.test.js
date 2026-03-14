/* Purpose: Validate required guest operational events are emitted with secret-safe metadata across failure paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postGuestRetryStart,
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

test('guest flow emits create-failed, cooldown, retry-expired, and reuse-attempt events without secrets', async () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      guestCreationFailuresRemaining: 3,
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const cooldownHeaders = {
      'x-guest-identity-key': 'ops-cooldown'
    };
    await postGuestSession(server.baseUrl, {}, cooldownHeaders);
    await postGuestSession(server.baseUrl, {}, cooldownHeaders);
    await postGuestSession(server.baseUrl, {}, cooldownHeaders);

    const safeRetryResponse = await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'ops-retry'
    });
    clock.advanceByMilliseconds(181000);
    await postGuestRetryStart(
      server.baseUrl,
      safeRetryResponse.body.guestSessionId,
      guestHeaders(safeRetryResponse.body.guestSessionId)
    );

    const events = context.services.guestOperationalEventService.listEvents();
    const serializedEvents = JSON.stringify(events);

    assert.equal(events.some((event) => event.eventType === 'create_failed'), true);
    assert.equal(events.some((event) => event.eventType === 'cooldown_triggered'), true);
    assert.equal(events.some((event) => event.eventType === 'retry_window_expired'), true);
    assert.equal(events.some((event) => event.eventType === 'terminated_reuse_attempt'), true);
    assert.equal(serializedEvents.includes('password'), false);
    assert.equal(serializedEvents.includes('secret-token'), false);
  } finally {
    await server.close();
  }
});
