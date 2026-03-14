/* Purpose: Verify expired, revoked, and superseded sessions are denied by the protected-route contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getProtectedGameplay, startTestServer } from '../../helpers/http.js';
import { seedRegisteredAccount, seedSession } from '../../helpers/auth-fixtures.js';
import { createTestApp } from '../../helpers/test-app.js';

test('protected gameplay routes return distinct validity errors for terminated, revoked, and superseded sessions', async () => {
  const { app, context } = createTestApp();
  const account = await seedRegisteredAccount(context, { suffix: 'contract-session-validity' });
  const server = await startTestServer(app);

  try {
    const terminated = seedSession(context, {
      accountId: account.accountId,
      sessionId: 'terminated-session',
      status: 'terminated',
      terminatedAt: '2026-03-14T12:00:00.000Z',
      terminationReason: 'explicit_logout'
    });
    const revoked = seedSession(context, {
      accountId: account.accountId,
      sessionId: 'revoked-session',
      status: 'revoked',
      terminatedAt: '2026-03-14T12:00:00.000Z',
      terminationReason: 'security_revocation'
    });
    const superseded = seedSession(context, {
      accountId: account.accountId,
      sessionId: 'superseded-session',
      status: 'terminated',
      supersededBySessionId: 'replacement-session',
      terminatedAt: '2026-03-14T12:00:00.000Z',
      terminationReason: 'session_replaced'
    });

    const terminatedResponse = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': terminated.sessionId
    });
    const revokedResponse = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': revoked.sessionId
    });
    const supersededResponse = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': superseded.sessionId
    });

    assert.equal(terminatedResponse.body.errorCode, 'SESSION_TERMINATED');
    assert.equal(revokedResponse.body.errorCode, 'SESSION_REVOKED');
    assert.equal(supersededResponse.body.errorCode, 'SESSION_SUPERSEDED');
  } finally {
    await server.close();
  }
});
