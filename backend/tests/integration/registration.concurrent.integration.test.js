/* Purpose: Verify concurrent identical submissions create at most one account and replay the rest. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('concurrent duplicate submissions return one create and replay the rest', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('integration-concurrent');

  try {
    const responses = await Promise.all(
      Array.from({ length: 10 }, () => postRegistration(server.baseUrl, payload))
    );

    assert.equal(
      responses.filter((response) => response.status === 201).length,
      1
    );
    assert.equal(
      responses.filter((response) => response.status === 200 && response.body.idempotentReplay).length,
      9
    );
    assert.equal(context.models.playerAccountModel.countAll(), 1);
    assert.equal(context.models.playerCompetitiveProfileModel.countAll(), 1);
    assert.equal(context.models.registrationIdempotencyModel.countAll(), 1);
  } finally {
    await server.close();
  }
});
