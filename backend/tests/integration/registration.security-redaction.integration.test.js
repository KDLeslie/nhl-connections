/* Purpose: Verify registration security events redact credentials across failure paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('security event payloads redact password data for validation, throttle, and failure events', async () => {
  const testControls = { failNextCreation: true };
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls
  });
  const server = await startTestServer(app);
  const invalidPayload = createRegistrationPayload('integration-redaction', { password: '' });

  try {
    await postRegistration(server.baseUrl, invalidPayload);
    await postRegistration(server.baseUrl, invalidPayload);
    await postRegistration(server.baseUrl, invalidPayload);
    await postRegistration(server.baseUrl, invalidPayload);
    await postRegistration(server.baseUrl, invalidPayload);
    await postRegistration(server.baseUrl, createRegistrationPayload('integration-failure-redaction'));

    const events = context.securityEventLogger.listEvents();
    assert.ok(events.some((event) => event.eventType === 'validation_failed'));
    assert.ok(events.some((event) => event.eventType === 'throttled'));
    assert.ok(events.some((event) => event.eventType === 'creation_failed'));

    for (const event of events) {
      const serialized = JSON.stringify(event);
      assert.doesNotMatch(serialized, /Strong/u);
      if (serialized.includes('requestBody')) {
        assert.match(serialized, /"password":"\[REDACTED\]"/u);
      }
    }
  } finally {
    await server.close();
  }
});
