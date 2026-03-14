/* Purpose: Execute the clarified UC-03 acceptance scenarios as automated backend tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getProtectedGameplay,
  postLogin,
  postLogout,
  postMfaVerify,
  startTestServer
} from '../helpers/http.js';
import { seedRegisteredAccount, verifyFastHash } from '../helpers/auth-fixtures.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('AT-03-01 logs in successfully without remember me', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-01' });
  const server = await startTestServer(app);

  try {
    const response = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.role, 'registered_user');
  } finally {
    await server.close();
  }
});

test('AT-03-02 preserves access through remember me across a simulated restart', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-02' });
  const server = await startTestServer(app);

  try {
    const login = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password,
      rememberMe: true
    });
    clock.advanceByMilliseconds(1000);
    const automatic = await postLogin(server.baseUrl, {
      rememberMeToken: login.body.rememberMeToken
    });
    assert.equal(automatic.status, 200);
    assert.equal(automatic.body.sessionId, login.body.sessionId);
  } finally {
    await server.close();
  }
});

test('AT-03-03 shows invalid-credential error and succeeds on retry', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-03' });
  const server = await startTestServer(app);

  try {
    const invalid = await postLogin(server.baseUrl, {
      email: account.email,
      password: 'WrongPassword1'
    });
    const valid = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    assert.equal(invalid.status, 401);
    assert.equal(valid.status, 200);
  } finally {
    await server.close();
  }
});

test('AT-03-04 and AT-03-05 enforce lockout and allow recovery after expiry', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-04' });
  const server = await startTestServer(app);

  try {
    let lastFailure;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      lastFailure = await postLogin(server.baseUrl, {
        email: account.email,
        password: 'WrongPassword1'
      });
    }
    const locked = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    clock.advanceByMilliseconds(15 * 60 * 1000 + 1000);
    const recovered = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    assert.equal(lastFailure.status, 423);
    assert.equal(locked.status, 423);
    assert.equal(recovered.status, 200);
  } finally {
    await server.close();
  }
});

test('AT-03-06 and AT-03-07 require MFA and reject invalid codes before a valid code succeeds', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, {
    mfaEnabled: true,
    suffix: 'at-03-06'
  });
  const server = await startTestServer(app);

  try {
    const login = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const invalid = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: login.body.mfaChallengeId,
      oneTimeCode: 'bad-code'
    });
    const valid = await postMfaVerify(server.baseUrl, {
      mfaChallengeId: login.body.mfaChallengeId,
      oneTimeCode: account.mfaCode
    });
    assert.equal(login.status, 202);
    assert.equal(invalid.status, 401);
    assert.equal(valid.status, 200);
  } finally {
    await server.close();
  }
});

test('AT-03-08 replaces the previous session on concurrent login', async () => {
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-08' });
  const server = await startTestServer(app);

  try {
    const first = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const second = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    const displaced = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': first.body.sessionId
    });
    assert.equal(second.body.previousSessionTerminated, true);
    assert.equal(displaced.body.errorCode, 'SESSION_SUPERSEDED');
  } finally {
    await server.close();
  }
});

test('AT-03-10 and AT-03-11 deny access when profile retrieval fails or is partial', async () => {
  const profileLoadModeByAccountId = {};
  const { app, context } = createTestApp({
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId,
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const failedAccount = await seedRegisteredAccount(context, { suffix: 'at-03-10' });
  const partialAccount = await seedRegisteredAccount(context, { suffix: 'at-03-11' });
  profileLoadModeByAccountId[failedAccount.accountId] = 'failed';
  profileLoadModeByAccountId[partialAccount.accountId] = 'missing_progress';
  const server = await startTestServer(app);

  try {
    const failed = await postLogin(server.baseUrl, {
      email: failedAccount.email,
      password: failedAccount.password
    });
    const partial = await postLogin(server.baseUrl, {
      email: partialAccount.email,
      password: partialAccount.password
    });
    assert.equal(failed.status, 503);
    assert.equal(partial.status, 503);
  } finally {
    await server.close();
  }
});

test('AT-03-12 keeps inactive sessions valid until explicit logout or revocation per clarified spec', async () => {
  const clock = createFakeClock();
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      authVerifyPasswordImplementation: verifyFastHash,
      profileLoadModeByAccountId: {},
      verifyMfaSecretImplementation: verifyFastHash
    }
  });
  const account = await seedRegisteredAccount(context, { suffix: 'at-03-12' });
  const server = await startTestServer(app);

  try {
    const login = await postLogin(server.baseUrl, {
      email: account.email,
      password: account.password
    });
    clock.advanceByMilliseconds(3 * 24 * 60 * 60 * 1000);
    const stillActive = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': login.body.sessionId
    });
    await postLogout(server.baseUrl, login.body.sessionId);
    const afterLogout = await getProtectedGameplay(server.baseUrl, {
      'x-session-id': login.body.sessionId
    });
    assert.equal(stillActive.status, 200);
    assert.equal(afterLogout.body.errorCode, 'SESSION_TERMINATED');
  } finally {
    await server.close();
  }
});
