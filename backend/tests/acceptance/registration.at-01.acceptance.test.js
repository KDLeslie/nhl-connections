/* Purpose: Execute the AT-01 acceptance scenarios as automated backend tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRegistration, startTestServer } from '../helpers/http.js';
import { createRegistrationPayload, fastHashPassword } from '../helpers/registration-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('AT-01-01 creates an account successfully with ELO and match-history tracking', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('at-01-01'));
    const profile = context.models.playerCompetitiveProfileModel.findByAccountId(response.body.accountId);

    assert.equal(response.status, 201);
    assert.equal(profile.eloRating, 1000);
    assert.equal(profile.matchHistoryEnabled, true);
  } finally {
    await server.close();
  }
});

test('AT-01-02 rejects missing required fields', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(
      server.baseUrl,
      createRegistrationPayload('at-01-02', { password: '' })
    );

    assert.equal(response.status, 400);
    assert.equal(context.models.playerAccountModel.countAll(), 0);
    assert.equal(response.body.fieldErrors[0].field, 'password');
  } finally {
    await server.close();
  }
});

test('AT-01-03 rejects invalid field formats', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(
      server.baseUrl,
      createRegistrationPayload('at-01-03', { email: 'bad-email' })
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.fieldErrors[0].reason, 'invalid_format');
  } finally {
    await server.close();
  }
});

test('AT-01-04 allows correction and successful resubmission after validation failure', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);

  try {
    await postRegistration(
      server.baseUrl,
      createRegistrationPayload('at-01-04', { email: 'bad-email' })
    );
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('at-01-04'));

    assert.equal(response.status, 201);
    assert.equal(context.models.playerAccountModel.countAll(), 1);
  } finally {
    await server.close();
  }
});

test('AT-01-05 rejects duplicate username or email values', async () => {
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('at-01-05');

  try {
    await postRegistration(server.baseUrl, payload);
    const response = await postRegistration(server.baseUrl, {
      ...createRegistrationPayload('at-01-05-second', {
        email: payload.email.toUpperCase(),
        password: 'DifferentPass1'
      }),
      email: payload.email.toUpperCase(),
    });

    assert.equal(response.status, 409);
    assert.equal(response.body.errorCode, 'duplicate_email');
  } finally {
    await server.close();
  }
});

test('AT-01-06 preserves no partial account when creation fails', async () => {
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls: { failNextCreation: true }
  });
  const server = await startTestServer(app);

  try {
    const response = await postRegistration(server.baseUrl, createRegistrationPayload('at-01-06'));

    assert.equal(response.status, 503);
    assert.equal(context.models.playerAccountModel.countAll(), 0);
    assert.equal(context.models.playerCompetitiveProfileModel.countAll(), 0);
  } finally {
    await server.close();
  }
});

test('AT-01-07 succeeds after retry once a transient system error is resolved', async () => {
  const testControls = { failNextCreation: true };
  const { app, context } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    testControls
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('at-01-07');

  try {
    await postRegistration(server.baseUrl, payload);
    const response = await postRegistration(server.baseUrl, payload);

    assert.equal(response.status, 201);
    assert.equal(context.models.playerAccountModel.countAll(), 1);
  } finally {
    await server.close();
  }
});

test('AT-01 throttle behavior exposes explicit retry timing during repeated failures', async () => {
  const clock = createFakeClock();
  const { app } = createTestApp({
    hashPasswordImplementation: fastHashPassword,
    now: () => clock.now()
  });
  const server = await startTestServer(app);
  const payload = createRegistrationPayload('at-01-throttle', { email: 'bad-email' });

  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await postRegistration(server.baseUrl, payload);
    }

    const response = await postRegistration(server.baseUrl, payload);
    assert.equal(response.status, 429);
    assert.equal(response.body.retryAfterSeconds, 900);
    assert.match(response.body.retryAfterHuman, /Try again in 15 minutes/u);
  } finally {
    await server.close();
  }
});
