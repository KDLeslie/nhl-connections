/* Purpose: Verify validation failure payload shapes for invalid and duplicate registration requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('validation failures return field-specific details with 400 and 409 responses', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const duplicatePayload = createRegistrationPayload('contract-duplicate');

  try {
    const invalidResponse = await postRegistration(server.baseUrl, {
      ...createRegistrationPayload('contract-invalid'),
      password: ''
    });
    await postRegistration(server.baseUrl, duplicatePayload);
    const duplicateResponse = await postRegistration(server.baseUrl, {
      ...createRegistrationPayload('contract-duplicate-second', {
        email: duplicatePayload.email.toUpperCase(),
        password: 'DifferentPass1'
      }),
      email: duplicatePayload.email.toUpperCase(),
    });

    assert.equal(invalidResponse.status, 400);
    assert.equal(invalidResponse.body.errorCode, 'missing_required_field');
    assert.deepEqual(invalidResponse.body.fieldErrors, [
      {
        field: 'password',
        message: 'Password is required.',
        reason: 'missing_required_field'
      }
    ]);

    assert.equal(duplicateResponse.status, 409);
    assert.equal(duplicateResponse.body.errorCode, 'duplicate_email');
    assert.deepEqual(duplicateResponse.body.fieldErrors, [
      {
        field: 'email',
        message: 'Email is already in use.',
        reason: 'duplicate_email'
      }
    ]);
  } finally {
    await server.close();
  }
});
