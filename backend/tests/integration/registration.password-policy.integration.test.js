/* Purpose: Verify password-policy rejection cases map to the required validation category. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('password policy rejects too-short, no-letter, and no-number passwords', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    for (const password of ['Short1', '12345678', 'Password']) {
      const response = await postRegistration(
        server.baseUrl,
        createRegistrationPayload(`password-${password}`, { password })
      );

      assert.equal(response.status, 400);
      assert.deepEqual(response.body.fieldErrors, [
        {
          field: 'password',
          message: 'Password must be at least 8 characters and include letters and numbers.',
          reason: 'password_policy_violation'
        }
      ]);
    }
  } finally {
    await server.close();
  }
});
