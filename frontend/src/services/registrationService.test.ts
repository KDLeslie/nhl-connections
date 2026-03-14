/* Purpose: Verify backend response statuses map to the expected frontend registration states. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerPlayer } from './registrationService';

function mockJsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status });
}

describe('registerPlayer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps successful responses to the success result', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      mockJsonResponse(
        {
          accountId: 'account-1',
          idempotentReplay: false,
          matchHistoryEnabled: true,
          message: 'Created.',
          role: 'registered_user',
          status: 'active'
        },
        201
      )
    );

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      accountId: 'account-1',
      idempotentReplay: false,
      kind: 'success',
      matchHistoryEnabled: true,
      message: 'Created.',
      role: 'registered_user',
      status: 'active'
    });
  });

  it('maps validation responses to validation_error results', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      mockJsonResponse(
        {
          errorCode: 'duplicate_email',
          fieldErrors: [
            {
              field: 'email',
              message: 'Email is already in use.',
              reason: 'duplicate_email'
            }
          ],
          message: 'The registration details are already in use.'
        },
        409
      )
    );

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'duplicate_email',
      fieldErrors: [
        {
          field: 'email',
          message: 'Email is already in use.',
          reason: 'duplicate_email'
        }
      ],
      kind: 'validation_error',
      message: 'The registration details are already in use.'
    });
  });

  it('defaults missing validation field errors to an empty list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      mockJsonResponse(
        {
          errorCode: 'invalid_registration',
          message: 'Please review the highlighted fields.'
        },
        400
      )
    );

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'invalid_registration',
      fieldErrors: [],
      kind: 'validation_error',
      message: 'Please review the highlighted fields.'
    });
  });

  it('maps throttled responses and falls back when human text is missing', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'throttled',
            message: 'Too many failed registration attempts.',
            retryAfterHuman: 'Try again in 15 minutes 0 seconds.',
            retryAfterSeconds: 900
          },
          429
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'throttled',
            message: 'Too many failed registration attempts.',
            retryAfterSeconds: 30
          },
          429
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'throttled',
            message: 'Too many failed registration attempts.'
          },
          429
        )
      );

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'throttled',
      kind: 'throttled',
      message: 'Too many failed registration attempts.',
      retryAfterHuman: 'Try again in 15 minutes 0 seconds.',
      retryAfterSeconds: 900
    });

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'throttled',
      kind: 'throttled',
      message: 'Too many failed registration attempts.',
      retryAfterHuman: 'Try again in 30 seconds.',
      retryAfterSeconds: 30
    });

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'throttled',
      kind: 'throttled',
      message: 'Too many failed registration attempts.',
      retryAfterHuman: 'Try again in 0 seconds.',
      retryAfterSeconds: 0
    });
  });

  it('maps retryable creation failures and throws on unexpected responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'ACCOUNT_CREATION_FAILED',
            message: 'Please retry shortly.',
            retryable: true
          },
          503
        )
      )
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            errorCode: 'UNKNOWN',
            message: 'Unexpected.'
          },
          418
        )
      );

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).resolves.toEqual({
      errorCode: 'ACCOUNT_CREATION_FAILED',
      kind: 'creation_failure',
      message: 'Please retry shortly.',
      retryable: true
    });

    await expect(
      registerPlayer({
        email: 'demo@example.com',
        password: 'StrongPass1',
        username: 'demo'
      })
    ).rejects.toThrow(/Unexpected registration response/u);
  });
});
