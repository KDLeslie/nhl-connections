/* Purpose: Verify protected gameplay routes require a registered_user session. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, seedSession } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('protected gameplay routes deny unauthenticated, guest, and admin access while allowing registered_user', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, { suffix: 'contract-role' });
  const server = await startTestServer(app);

  try {
    const unauthenticated = await getProtectedGameplay(server.baseUrl);
    const guestSession = seedSession(context, {
      accountId: account.accountId,
      role: 'guest_user',
      sessionId: 'guest-session'
    });
    const adminSession = seedSession(context, {
      accountId: account.accountId,
      role: 'admin',
      sessionId: 'admin-session',
      status: 'terminated',
      terminatedAt: '2026-03-14T12:00:00.000Z',
      terminationReason: 'seeded'
    });
    const registeredSession = seedSession(context, {
      accountId: account.accountId,
      sessionId: 'registered-session'
    });

    const guest = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': guestSession.sessionId
    });
    const admin = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': adminSession.sessionId
    });
    const registered = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': registeredSession.sessionId
    });

    assert.equal(unauthenticated.status, 401);
    assert.equal(guest.status, 403);
    assert.equal(admin.status, 401);
    assert.equal(registered.status, 200);
  } finally {
    await server.close();
  }
});
