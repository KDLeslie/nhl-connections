/* Purpose: Verify stable validation taxonomy codes for invalid registration requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('validation payloads classify each failure into a stable category', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, {
      ...createRegistrationPayload('contract-codes'),
      email: 'invalid-email',
      password: 'short'
    });

    assert.equal(response.status, 400);
    assert.deepEqual(
      response.body.fieldErrors.map((fieldError) => fieldError.reason).sort(),
      ['invalid_format', 'password_policy_violation']
    );
  } finally {
    await server.close();
  }
});
