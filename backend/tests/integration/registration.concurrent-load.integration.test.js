/* Purpose: Verify the registration path preserves at-most-once semantics under a 200-request load mix. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('two hundred concurrent attempts maintain replay and uniqueness guarantees without partial writes', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const duplicatePayload = createRegistrationPayload('load-duplicate');
  const payloads = [
    ...Array.from({ length: 50 }, () => duplicatePayload),
    ...Array.from({ length: 150 }, (_, index) => createRegistrationPayload(`load-${index}`))
  ];

  try {
    const responses = await Promise.all(
      payloads.map((payload) => postRegistration(server.baseUrl, payload))
    );

    assert.equal(responses.some((response) => response.status >= 400), false);
    assert.equal(context.models.playerAccountModel.countAll(), 151);
    assert.equal(context.models.playerCompetitiveProfileModel.countAll(), 151);
    assert.equal(context.models.registrationIdempotencyModel.countAll(), 151);
    assert.equal(
      responses.filter((response) => response.status === 200 && response.body.idempotentReplay).length,
      49
    );
  } finally {
    await server.close();
  }
});
