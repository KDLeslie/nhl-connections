/* Purpose: Verify the success contract for optional account registration. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('POST /api/players/register returns the documented 201 success payload', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('contract-success'));

    assert.equal(response.status, 201);
    assert.equal(typeof response.body.accountId, 'string');
    assert.equal(response.body.role, 'registered_user');
    assert.equal(response.body.status, 'active');
    assert.equal(response.body.eloTrackingEnabled, true);
    assert.equal(response.body.matchHistoryEnabled, true);
    assert.equal(response.body.idempotentReplay, false);
    assert.match(response.body.message, /created successfully/u);
  } finally {
    await server.close();
  }
});
