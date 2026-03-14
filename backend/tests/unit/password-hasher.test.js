/* Purpose: Verify the Argon2id password helper stores hashes and validates them correctly. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from '../../src/security/password-hasher.js';

test('hashPassword produces a non-plaintext hash that verifies correctly', async () => {
  const password = 'StrongPassword1';
  const passwordHash = await hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.match(passwordHash, /^\$argon2id\$/u);
  assert.equal(await verifyPassword(passwordHash, password), true);
  assert.equal(await verifyPassword(passwordHash, 'WrongPassword1'), false);
});
