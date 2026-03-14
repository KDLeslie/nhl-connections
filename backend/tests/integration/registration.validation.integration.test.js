/* Purpose: Verify players can recover from validation failures and complete registration after correction. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('missing-field validation failures do not create an account and allow corrected resubmission', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const invalidPayload = createRegistrationPayload('integration-validation', { password: '' });
  const validPayload = createRegistrationPayload('integration-validation');

  try {
    const invalidResponse = await postRegistration(server.baseUrl, invalidPayload);
    const validResponse = await postRegistration(server.baseUrl, validPayload);

    assert.equal(invalidResponse.status, 400);
    assert.equal(context.models.playerAccountModel.countAll(), 1);
    assert.equal(validResponse.status, 201);
    assert.equal(validResponse.body.matchHistoryEnabled, true);
  } finally {
    await server.close();
  }
});
