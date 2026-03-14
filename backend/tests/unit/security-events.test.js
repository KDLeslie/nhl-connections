/* Purpose: Verify security event metadata is redacted before it is exposed to logs or tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSecurityEventLogger } from '../../src/observability/security-events.js';

test('security event logger redacts nested password and secret metadata', () => {
  const logger = createSecurityEventLogger();

  logger.record({
    eventType: 'validation_failed',
    identityKey: 'user::user@example.com',
    metadata: {
      nested: {
        passwordHash: 'not-real',
        secretToken: 'hidden'
      },
      password: 'StrongPass1'
    },
    occurredAt: '2026-03-13T12:00:00.000Z'
  });

  assert.deepEqual(logger.listEvents()[0].metadata, {
    nested: {
      passwordHash: '[REDACTED]',
      secretToken: '[REDACTED]'
    },
    password: '[REDACTED]'
  });
});
