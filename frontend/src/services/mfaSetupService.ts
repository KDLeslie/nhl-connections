/* Purpose: Request a pending TOTP setup so registration can provision authenticator-app MFA. */
import { postJson } from './apiClient';

export interface MfaTotpSetupPayload {
  email?: string;
  username?: string;
}

export interface MfaTotpSetup {
  accountName: string;
  expiresAt: string;
  issuer: string;
  manualEntryKey: string;
  mfaMethod: 'totp';
  periodSeconds: number;
  provisioningUri: string;
  qrCodeSvg: string | null;
  setupId: string;
}

/**
 * Create a pending TOTP setup for the registration flow.
 */
export async function createMfaTotpSetup(
  payload: MfaTotpSetupPayload
): Promise<MfaTotpSetup> {
  const response = await postJson<MfaTotpSetup>('/api/auth/mfa/setup', payload);
  if (response.status !== 201) {
    throw new Error('Unable to initialize MFA setup.');
  }

  return response.data;
}
