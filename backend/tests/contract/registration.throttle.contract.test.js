/* Purpose: Verify throttle responses include explicit machine and human retry guidance. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('the fifth failed submission triggers a 429 response with retry guidance', async () => {
  const clock = createFakeClock();
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    now: () => clock.now()
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('contract-throttle', { email: 'bad-email' });

  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await postRegistration(server.baseUrl, payload);
      assert.equal(response.status, 400);
    }

    const throttledResponse = await postRegistration(server.baseUrl, payload);

    assert.equal(throttledResponse.status, 429);
    assert.equal(throttledResponse.body.errorCode, 'throttled');
    assert.equal(throttledResponse.body.retryAfterSeconds, 900);
    assert.match(throttledResponse.body.retryAfterHuman, /Try again in 15 minutes/u);
  } finally {
    await server.close();
  }
});
