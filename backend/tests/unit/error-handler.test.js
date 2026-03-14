/* Purpose: Verify API error mapping stays stable for explicit and unexpected failures. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, toErrorResponse } from '../../src/api/error-handler.js';

test('toErrorResponse preserves ApiError details', () => {
  const response = toErrorResponse(
    new ApiError({
      status: 429,
      errorCode: 'throttled',
      message: 'Try later.',
      fieldErrors: [{ field: 'email', reason: 'duplicate_email', message: 'Taken.' }],
      retryAfterHuman: 'Try again in 1 minute 0 seconds.',
      retryAfterSeconds: 60,
      retryable: true
    })
  );

  assert.deepEqual(response, {
    status: 429,
    body: {
      errorCode: 'throttled',
      fieldErrors: [{ field: 'email', reason: 'duplicate_email', message: 'Taken.' }],
      message: 'Try later.',
      retryAfterHuman: 'Try again in 1 minute 0 seconds.',
      retryAfterSeconds: 60,
      retryable: true
    }
  });
});

test('toErrorResponse hides unexpected error internals', () => {
  const response = toErrorResponse(new Error('boom'));

  assert.equal(response.status, 500);
  assert.equal(response.body.errorCode, 'INTERNAL_SERVER_ERROR');
});
