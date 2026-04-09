/* Purpose: Provision pending TOTP secrets for authenticator-app enrollment before registration completes. */
import { randomUUID } from 'node:crypto';
import {
  createTotpProvisioningUri,
  generateBase32Secret,
} from '../../security/totp.js';

/**
 * Create the TOTP setup service used by the optional registration flow.
 * @param {{
 *   clock: { now: () => Date },
 *   mfaTotpSetupModel: ReturnType<import('../../models/auth/MfaTotpSetup.js').createMfaTotpSetupModel>,
 *   qrCodeRenderer?: { renderSvg: (text: string) => Promise<string | null> },
 *   totpConfig: ReturnType<import('../../config/authTotp.js').getAuthTotpConfig>,
 *   totpSecretSealer: ReturnType<import('../../security/totpSecretSealer.js').createTotpSecretSealer>
 * }} options
 */
export function createMfaTotpSetupService({
  clock,
  mfaTotpSetupModel,
  qrCodeRenderer = {
    async renderSvg() {
      return null;
    }
  },
  totpConfig,
  totpSecretSealer
}) {
  function resolveAccountName({ email, username }) {
    if (email) {
      return email;
    }

    if (username) {
      return username;
    }

    return 'new-account';
  }

  return {
    async createSetup({ email = '', username = '' } = {}) {
      const createdAt = clock.now();
      const expiresAt = new Date(
        createdAt.getTime() + totpConfig.setupLifetimeMinutes * 60 * 1000
      );
      const secret = generateBase32Secret(totpConfig.secretLengthBytes);
      const provisioningUri = createTotpProvisioningUri({
        accountName: resolveAccountName({ email, username }),
        digits: totpConfig.digits,
        issuer: totpConfig.issuer,
        periodSeconds: totpConfig.periodSeconds,
        secret
      });
      const sealedSecret = totpSecretSealer.sealSecret(secret);
      const setup = mfaTotpSetupModel.create({
        ...sealedSecret,
        createdAt: createdAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        setupId: randomUUID(),
        status: 'pending'
      });

      return {
        accountName: resolveAccountName({ email, username }),
        expiresAt: setup.expiresAt,
        issuer: totpConfig.issuer,
        manualEntryKey: secret,
        mfaMethod: 'totp',
        periodSeconds: totpConfig.periodSeconds,
        provisioningUri,
        qrCodeSvg: await qrCodeRenderer.renderSvg(provisioningUri),
        setupId: setup.setupId
      };
    }
  };
}
