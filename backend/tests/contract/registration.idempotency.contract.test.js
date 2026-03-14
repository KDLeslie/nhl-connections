/* Purpose: Verify the contract-level replay semantics for identical registration retries. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('identical registration replays return 200 with the original account outcome', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('contract-replay');

  try {
    const firstResponse = await postRegistration(server.baseUrl, payload);
    const secondResponse = await postRegistration(server.baseUrl, payload);

    assert.equal(firstResponse.status, 201);
    assert.equal(secondResponse.status, 200);
    assert.equal(secondResponse.body.accountId, firstResponse.body.accountId);
    assert.equal(secondResponse.body.idempotentReplay, true);
    assert.match(secondResponse.body.message, /existing registration result/u);
  } finally {
    await server.close();
  }
});
