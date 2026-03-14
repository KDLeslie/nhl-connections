/* Purpose: Verify retryable system-failure contract semantics for registration creation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('creation failures return a 503 ACCOUNT_CREATION_FAILED response', async () => {
  const testControls = { failNextCreation: true };
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('contract-failure'));

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'ACCOUNT_CREATION_FAILED');
    assert.equal(response.body.retryable, true);
  } finally {
    await server.close();
  }
});
