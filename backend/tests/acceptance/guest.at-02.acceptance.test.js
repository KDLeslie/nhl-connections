/* Purpose: Execute the AT-02 guest-play acceptance scenarios as automated tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteGuestSession,
  postGuestRetryStart,
  postGuestSession,
  startTestServer
} from '../helpers/http.js';
import { createTestApp } from '../helpers/test-app.js';

function guestHeaders(guestSessionId) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

test('AT-02-01 start and play as guest successfully', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const startResponse = await postGuestSession(server.baseUrl, {
      mode: 'ranked'
    });
    const exitResponse = await deleteGuestSession(
      server.baseUrl,
      startResponse.body.guestSessionId,
      guestHeaders(startResponse.body.guestSessionId)
    );

    assert.equal(startResponse.status, 201);
    assert.equal(startResponse.body.gameStatus, 'active');
    assert.equal(exitResponse.status, 204);
  } finally {
    await server.close();
  }
});

test('AT-02-02 guest session creation failure', async () => {
  const { app } = createTestApp({
    testControls: {
      guestCreationFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'acceptance-create-failure'
    });

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'GUEST_SESSION_UNAVAILABLE');
  } finally {
    await server.close();
  }
});

test('AT-02-03 game session fails to start after guest session created', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const response = await postGuestSession(server.baseUrl);

    assert.equal(response.status, 503);
    assert.equal(response.body.safeRetryState, true);
    assert.equal(response.body.guestSessionStatus, 'retry_pending');
  } finally {
    await server.close();
  }
});

test('AT-02-04 retry after guest session creation failure succeeds once the transient issue clears', async () => {
  const testControls = {
    guestCreationFailuresRemaining: 1
  };
  const { app } = createTestApp({
    testControls
  });
  const server = await startTestServer(app);

  try {
    await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'acceptance-retry'
    });
    const response = await postGuestSession(server.baseUrl, {}, {
      'x-guest-identity-key': 'acceptance-retry'
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.gameStatus, 'active');
  } finally {
    await server.close();
  }
});

test('AT-02-05 exit terminates the guest session and blocks reuse', async () => {
  const { app } = createTestApp({
    testControls: {
      initialGameStartFailuresRemaining: 1
    }
  });
  const server = await startTestServer(app);

  try {
    const safeRetryResponse = await postGuestSession(server.baseUrl);
    await deleteGuestSession(
      server.baseUrl,
      safeRetryResponse.body.guestSessionId,
      guestHeaders(safeRetryResponse.body.guestSessionId)
    );
    const reuseResponse = await postGuestRetryStart(
      server.baseUrl,
      safeRetryResponse.body.guestSessionId,
      guestHeaders(safeRetryResponse.body.guestSessionId)
    );

    assert.equal(reuseResponse.status, 410);
    assert.equal(reuseResponse.body.requiresNewGuestStart, true);
  } finally {
    await server.close();
  }
});
