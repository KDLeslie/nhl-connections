/* Purpose: Verify unauthenticated and guest callers are denied protected gameplay access. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, seedSession } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('protected gameplay denies unauthenticated and guest sessions', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, { suffix: 'integration-role' });
  const guestSession = seedSession(context, {
    accountId: account.accountId,
    role: 'guest_user',
    sessionId: 'guest-only-session'
  });
  const server = await startTestServer(app);

  try {
    const unauthenticated = await getProtectedGameplay(server.baseUrl);
    const guest = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': guestSession.sessionId
    });

    assert.equal(unauthenticated.status, 401);
    assert.equal(guest.status, 403);
  } finally {
    await server.close();
  }
});
