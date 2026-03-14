/* Purpose: Verify observability counters aggregate the required event types in 1-minute buckets. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('metrics aggregate validation, throttle, idempotent, and failure events by minute', async () => {
  const clock = createFakeClock();
  const testControls = { failNextCreation: false };
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    now: () => clock.now(),
    testControls
  });
  const server = await startTestServer(app);
  const replayPayload = createRegistrationPayload('integration-metrics');
  const invalidPayload = createRegistrationPayload('integration-metrics-bad', { email: 'bad-email' });

  try {
    await postRegistration(server.baseUrl, replayPayload);
    await postRegistration(server.baseUrl, replayPayload);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await postRegistration(server.baseUrl, invalidPayload);
    }
    testControls.failNextCreation = true;
    await postRegistration(server.baseUrl, createRegistrationPayload('integration-metrics-failure'));

    const bucket = context.metricCollector.getBucket(clock.now());
    assert.equal(bucket['registration_success:all'], 1);
    assert.equal(bucket['idempotent_suppressed:all'], 1);
    assert.equal(bucket['validation_failure:invalid_format'], 5);
    assert.equal(bucket['throttle_activation:all'], 1);
    assert.equal(bucket['creation_failed:all'], 1);
  } finally {
    await server.close();
  }
});
