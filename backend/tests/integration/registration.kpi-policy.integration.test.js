/* Purpose: Verify blocked submissions do not count as successful completion metrics. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('invalid and throttled submissions do not increment registration_success metrics', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    now: () => clock.now()
  });
  const server = await startTestServer(app);
  const invalidPayload = createRegistrationPayload('integration-kpi', { password: '' });
  const validPayload = createRegistrationPayload('integration-kpi');

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await postRegistration(server.baseUrl, invalidPayload);
    }

    await postRegistration(server.baseUrl, validPayload);

    const bucket = context.metricCollector.getBucket(clock.now());
    assert.equal(bucket['registration_success:all'] ?? 0, 0);
    assert.equal(bucket['validation_failure:missing_required_field'], 5);
    assert.equal(bucket['throttle_activation:all'], 1);
  } finally {
    await server.close();
  }
});
