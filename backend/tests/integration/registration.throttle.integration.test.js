/* Purpose: Verify the quantified throttle trigger, cooldown period, and recovery behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('five failures in ten minutes trigger cooldown and the player can retry after it expires', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    now: () => clock.now()
  });
  const server = await startTestServer(app);
  const invalidPayload = createRegistrationPayload('integration-throttle', { password: '' });
  const validPayload = createRegistrationPayload('integration-throttle');

  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await postRegistration(server.baseUrl, invalidPayload);
      assert.equal(response.status, 400);
    }

    const triggerResponse = await postRegistration(server.baseUrl, invalidPayload);
    const cooldownResponse = await postRegistration(server.baseUrl, validPayload);

    assert.equal(triggerResponse.status, 429);
    assert.equal(cooldownResponse.status, 429);
    assert.equal(context.models.registrationAttemptWindowModel.listFailures().length, 5);

    clock.advanceByMilliseconds(15 * 60 * 1000 + 1000);
    const recoveredResponse = await postRegistration(server.baseUrl, validPayload);
    assert.equal(recoveredResponse.status, 201);
  } finally {
    await server.close();
  }
});
