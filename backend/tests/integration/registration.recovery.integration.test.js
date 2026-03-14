/* Purpose: Verify a retry after recovery succeeds and emits both failure and recovery evidence. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('a player can retry after transient failure and complete registration exactly once', async () => {
  const testControls = { failNextCreation: true };
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('integration-recovery');

  try {
    const failureResponse = await postRegistration(server.baseUrl, payload);
    const successResponse = await postRegistration(server.baseUrl, payload);
    const eventTypes = context.securityEventLogger.listEvents().map((event) => event.eventType);

    assert.equal(failureResponse.status, 503);
    assert.equal(successResponse.status, 201);
    assert.equal(context.models.playerAccountModel.countAll(), 1);
    assert.deepEqual(
      eventTypes.filter((eventType) => eventType.startsWith('creation_')).sort(),
      ['creation_failed', 'creation_recovered']
    );
  } finally {
    await server.close();
  }
});
