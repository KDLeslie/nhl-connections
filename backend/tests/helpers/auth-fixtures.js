/* Purpose: Seed reusable secure-login accounts, profiles, and sessions for backend auth tests. */
import { randomUUID } from 'node:crypto';
import { getAuthTotpConfig } from '../../src/config/authTotp.js';
import { generateBase32Secret, generateTotpCode } from '../../src/security/totp.js';
import { createTotpSecretSealer } from '../../src/security/totpSecretSealer.js';
import { fastHashPassword } from './registration-fixtures.js';

/**
 * Verify a fast test hash against a plaintext value.
 * @param {string} storedHash
 * @param {string} value
 */
export async function verifyFastHash(storedHash, value) {
  return storedHash === (await fastHashPassword(value));
}

/**
 * Seed a registered player account and optional profile for auth tests.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   accountId?: string,
 *   createdAt?: string,
 *   createProfile?: boolean,
 *   email?: string,
 *   eloRating?: number,
 *   legacyMfa?: boolean,
 *   lockoutUntil?: string | null,
 *   matchHistoryEnabled?: boolean,
 *   mfaCode?: string,
 *   mfaEnabled?: boolean,
 *   mfaSecret?: string,
 *   password?: string,
 *   role?: string,
 *   status?: string,
 *   suffix?: string,
 *   username?: string
 * }} options
 */
export async function seedRegisteredAccount(context, options = {}) {
  const suffix = options.suffix ?? 'auth-player';
  const createdAt = options.createdAt ?? '2026-03-14T12:00:00.000Z';
  const accountId = options.accountId ?? `account-${suffix}`;
  const password = options.password ?? `Strong${suffix.replace(/[^a-z0-9]/gi, '')}1`;
  const email = options.email ?? `${suffix}@example.com`;
  const username = options.username ?? `user_${suffix.replace(/[^a-z0-9]/gi, '_')}`;
  const totpConfig = getAuthTotpConfig();
  const mfaSecret =
    options.mfaSecret ?? (options.mfaEnabled ? generateBase32Secret(totpConfig.secretLengthBytes) : null);
  const mfaCode =
    options.mfaCode ??
    (options.mfaEnabled && mfaSecret
      ? generateTotpCode({
          date: context.auth.clock.now(),
          digits: totpConfig.digits,
          periodSeconds: totpConfig.periodSeconds,
          secret: mfaSecret
        })
      : '246810');
  const passwordHash = await fastHashPassword(password);
  const totpSecretSealer = createTotpSecretSealer({
    encryptionKey: totpConfig.encryptionKey
  });
  const sealedSecret =
    options.mfaEnabled && mfaSecret ? totpSecretSealer.sealSecret(mfaSecret) : null;
  const mfaCodeHash =
    options.mfaEnabled && options.legacyMfa ? await fastHashPassword(mfaCode) : null;

  const account = context.models.registeredPlayerAccountModel.create({
    accountId,
    consecutiveFailedCount: 0,
    createdAt,
    creationSource: 'seeded_test',
    emailCanonical: email.toLowerCase(),
    lockoutUntil: options.lockoutUntil ?? null,
    mfaCodeHash,
    mfaEnabled: options.mfaEnabled ?? false,
    mfaTotpLastUsedStep: null,
    mfaTotpSecretCiphertext: sealedSecret?.secretCiphertext ?? null,
    mfaTotpSecretCreatedAt: options.mfaEnabled ? createdAt : null,
    mfaTotpSecretIv: sealedSecret?.secretIv ?? null,
    mfaTotpSecretTag: sealedSecret?.secretTag ?? null,
    passwordHash,
    role: options.role ?? 'registered_user',
    status: options.status ?? 'active',
    updatedAt: createdAt,
    username
  });

  if (options.createProfile !== false) {
    context.models.playerCompetitiveProfileModel.create({
      accountId,
      eloRating: options.eloRating ?? 1000,
      initializedAt: createdAt,
      matchHistoryEnabled: options.matchHistoryEnabled ?? true,
      profileId: `profile-${suffix}`
    });
  }

  return {
    ...account,
    email,
    mfaCode,
    mfaSecret,
    password
  };
}

/**
 * Seed an authenticated session for protected-route tests.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   accountId: string,
 *   createdAt?: string,
 *   rememberMe?: boolean,
 *   role?: string,
 *   sessionId?: string,
 *   status?: string,
 *   supersededBySessionId?: string | null,
 *   terminatedAt?: string | null,
 *   terminationReason?: string | null
 * }} options
 */
export function seedSession(context, options) {
  const createdAt = options.createdAt ?? '2026-03-14T12:00:00.000Z';
  return context.models.authenticatedSessionModel.create({
    accountId: options.accountId,
    createdAt,
    lastAuthenticatedAt: createdAt,
    rememberMe: options.rememberMe ?? false,
    rememberMeExpiresAt: null,
    rememberMeTokenHash: null,
    role: options.role ?? 'registered_user',
    sessionId: options.sessionId ?? randomUUID(),
    status: options.status ?? 'active',
    supersededBySessionId: options.supersededBySessionId ?? null,
    terminatedAt: options.terminatedAt ?? null,
    terminationReason: options.terminationReason ?? null,
    updatedAt: createdAt
  });
}

/**
 * Seed guest session state for protected guest-profile tests.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   createdAt?: string,
 *   guestSessionId?: string,
 *   modeAccess?: string[],
 *   preferredMode?: string,
 *   role?: 'guest_user'
 * }} options
 */
export function seedGuestSession(context, options = {}) {
  const createdAt = options.createdAt ?? '2026-03-14T12:00:00.000Z';
  return context.models.guestSessionModel.create({
    createdAt,
    guestSessionId: options.guestSessionId,
    modeAccess: options.modeAccess ?? ['ranked', 'casual', 'practice'],
    preferredMode: options.preferredMode ?? 'ranked',
    role: options.role ?? 'guest_user'
  });
}

/**
 * Seed deterministic match history for profile summary and history tests.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   accountId: string,
 *   games: Array<{
 *     gameId: string,
 *     opponentLabel: string,
 *     outcome: string,
 *     playedAt: string
 *   }>
 * }} options
 */
export function seedMatchHistory(context, options) {
  return options.games.map((game) =>
    context.models.playerMatchHistoryModel.create({
      accountId: options.accountId,
      gameId: game.gameId,
      opponentLabel: game.opponentLabel,
      outcome: game.outcome,
      playedAt: game.playedAt
    })
  );
}
