/* Purpose: Verify creation failures roll back all writes and leave the caller effectively unregistered. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('system failures do not leave usable partial account, profile, or idempotency records', async () => {
  const testControls = { failNextCreation: true };
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('integration-failure'));

    assert.equal(response.status, 503);
    assert.equal(context.models.playerAccountModel.countAll(), 0);
    assert.equal(context.models.playerCompetitiveProfileModel.countAll(), 0);
    assert.equal(context.models.registrationIdempotencyModel.countAll(), 0);
  } finally {
    await server.close();
  }
});
