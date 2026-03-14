/* Purpose: Verify successful registration persists the expected account and competitive profile state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createTestApp } from '../helpers/test-app.js';

test('a valid registration creates one active account with competitive tracking enabled', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('integration-success');

  try {
    const response = await postRegistration(server.baseUrl, payload);
    const account = context.models.playerAccountModel.findById(response.body.accountId);
    const profile = context.models.playerCompetitiveProfileModel.findByAccountId(response.body.accountId);

    assert.equal(response.status, 201);
    assert.equal(context.models.playerAccountModel.countAll(), 1);
    assert.equal(context.models.playerCompetitiveProfileModel.countAll(), 1);
    assert.equal(account.username, payload.username);
    assert.equal(account.role, 'registered_user');
    assert.equal(account.status, 'active');
    assert.equal(profile.eloRating, 1000);
    assert.equal(profile.matchHistoryEnabled, true);
  } finally {
    await server.close();
  }
});
