/* Purpose: Verify the TOTP setup contract used by registration MFA provisioning. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMfaSetup, startTestServer } from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('POST /api/auth/mfa/setup returns a pending TOTP setup payload', async () => {
  const { app } = createTestApp({
    now: () => new Date('2026-04-09T18:00:00.000Z')
  });
  const server = await startTestServer(app);

  try {
    const response = await postMfaSetup(server.baseUrl, {
      email: 'player@example.com',
      username: 'player_one'
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.mfaMethod, 'totp');
    assert.equal(typeof response.body.setupId, 'string');
    assert.equal(typeof response.body.manualEntryKey, 'string');
    assert.equal(typeof response.body.provisioningUri, 'string');
    assert.equal(response.body.issuer, 'NHL Connect');
    assert.equal(response.body.accountName, 'player@example.com');
    assert.equal(response.body.periodSeconds, 30);
  } finally {
    await server.close();
  }
});
