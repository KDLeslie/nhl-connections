/* Purpose: Generate secure UC-17 invite credentials and evaluate their expiration state. */
import { randomBytes } from 'node:crypto';
import { LOBBY_LIMITS } from '../config/lobby.js';
import { createInviteCredentialRecord } from '../models/lobby.js';
import { INVITE_CREDENTIAL_STATUS } from '../types/lobby.js';

function defaultGenerateValue() {
  return randomBytes(8).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase();
}

/**
 * Create the invite-code service.
 * @param {{
 *   baseUrl?: string,
 *   clock?: { now: () => Date },
 *   generateValue?: () => string,
 *   inviteExpiryHours?: number
 * }} options
 */
export function createInviteCodeService({
  baseUrl = 'http://localhost:5173/lobbies',
  clock = { now: () => new Date() },
  generateValue = defaultGenerateValue,
  inviteExpiryHours = LOBBY_LIMITS.inviteExpiryHours
} = {}) {
  function createInviteLink(inviteCode) {
    return `${baseUrl}/join/${inviteCode}`;
  }

  return {
    createInviteCredential({ lobbyId }) {
      const createdAt = clock.now();
      const expiresAt = new Date(createdAt.getTime() + (inviteExpiryHours * 60 * 60 * 1000));
      const inviteCode = generateValue();

      return createInviteCredentialRecord({
        expiresAt: expiresAt.toISOString(),
        inviteCode,
        inviteLink: createInviteLink(inviteCode),
        lobbyId
      });
    },
    invalidateInvite(credential, options = {}) {
      return {
        ...credential,
        regeneratedAt: options.regeneratedAt ?? clock.now().toISOString(),
        regeneratedByParticipantId: options.regeneratedByParticipantId ?? null,
        status: INVITE_CREDENTIAL_STATUS.INVALIDATED
      };
    },
    isExpired(credential) {
      return new Date(credential.expiresAt).getTime() <= clock.now().getTime();
    }
  };
}
