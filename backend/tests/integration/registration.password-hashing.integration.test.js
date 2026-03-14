/* Purpose: Verify created accounts persist Argon2id hashes instead of plaintext passwords. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyPassword } from '../../src/security/password-hasher.js';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('stored credentials are hashed and can be verified without storing plaintext', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('integration-hash');

  try {
    const response = await postRegistration(server.baseUrl, payload);
    const account = context.models.playerAccountModel.findById(response.body.accountId);

    assert.equal(response.status, 201);
    assert.notEqual(account.passwordHash, payload.password);
    assert.match(account.passwordHash, /^\$argon2id\$/u);
    assert.equal(await verifyPassword(account.passwordHash, payload.password), true);
  } finally {
    await server.close();
  }
});
