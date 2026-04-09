/* Purpose: Verify the MFA setup client maps successful setup responses and rejects unexpected statuses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMfaTotpSetup } from './mfaSetupService';

describe('createMfaTotpSetup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the pending MFA setup payload when the API succeeds', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          accountName: 'demo_user',
          expiresAt: '2026-04-09T18:10:00.000Z',
          issuer: 'NHL Connect',
          manualEntryKey: 'JBSWY3DPEHPK3PXP',
          mfaMethod: 'totp',
          periodSeconds: 30,
          provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
          qrCodeSvg: '<svg />',
          setupId: 'setup-1'
        }),
        { status: 201 }
      )
    );

    await expect(
      createMfaTotpSetup({
        email: 'demo@example.com',
        username: 'demo_user'
      })
    ).resolves.toEqual({
      accountName: 'demo_user',
      expiresAt: '2026-04-09T18:10:00.000Z',
      issuer: 'NHL Connect',
      manualEntryKey: 'JBSWY3DPEHPK3PXP',
      mfaMethod: 'totp',
      periodSeconds: 30,
      provisioningUri: 'otpauth://totp/NHL%20Connect%3Ademo_user?secret=JBSWY3DPEHPK3PXP',
      qrCodeSvg: '<svg />',
      setupId: 'setup-1'
    });
  });

  it('throws when the API does not return a created response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Unexpected.'
        }),
        { status: 200 }
      )
    );

    await expect(
      createMfaTotpSetup({
        username: 'demo_user'
      })
    ).rejects.toThrow(/Unable to initialize MFA setup/u);
  });
});
