/* Purpose: Verify guest RBAC boundaries and retry-after payload guarantees on guest-session endpoints. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
  postGuestRetryStart,
  postGuestSession,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

function guestHeaders(guestSessionId, overrides = {}) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user',
    ...overrides
  };
}

test('guest-session endpoints reject non-guest callers and mismatched guest credentials', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const createForbidden = await postGuestSession(server.baseUrl, {}, {
      'x-player-role': 'registered_user'
    });
    assert.equal(createForbidden.status, 403);

    const retryableStart = await postGuestSession(server.baseUrl);
    const retryForbidden = await postGuestRetryStart(
      server.baseUrl,
      retryableStart.body.guestSessionId,
      {
        'x-guest-session-id': retryableStart.body.guestSessionId,
        'x-player-role': 'registered_user'
      }
    );
    assert.equal(retryForbidden.status, 403);

    const deleteForbidden = await deleteGuestSession(
      server.baseUrl,
      retryableStart.body.guestSessionId,
      guestHeaders(retryableStart.body.guestSessionId, {
        'x-guest-session-id': 'different-session'
      })
    );
    assert.equal(deleteForbidden.status, 403);
  } finally {
    await server.close();
  }
});

test('cooldown responses always include retryAfterSeconds for guest-session creation attempts', async () => {
  const { app } = createTestApp({
    testControls: {
      guestCreationFailuresRemaining: 4
    }
  });
  const server = await startTestServer(app);

  try {
    const headers = {
      'x-guest-identity-key': 'authz-retry-after'
    };

    await postGuestSession(server.baseUrl, {}, headers);
    await postGuestSession(server.baseUrl, {}, headers);
    const thresholdResponse = await postGuestSession(server.baseUrl, {}, headers);
    const blockedResponse = await postGuestSession(server.baseUrl, {}, headers);

    assert.equal(thresholdResponse.status, 429);
    assert.equal(typeof thresholdResponse.body.retryAfterSeconds, 'number');
    assert.equal(blockedResponse.status, 429);
    assert.equal(typeof blockedResponse.body.retryAfterSeconds, 'number');
  } finally {
    await server.close();
  }
});
