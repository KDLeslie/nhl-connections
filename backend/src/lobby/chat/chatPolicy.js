/* Purpose: Store session-scoped lobby-chat policy and participant permission state for UC-23. */
import { ROLES } from '../../security/roles.js';
import { CHAT_PERMISSION_STATE, cloneChatValue } from './chatTypes.js';

export const DEFAULT_CHAT_POLICY = Object.freeze({
  chatEnabled: true,
  cooldownSeconds: 15,
  historyLimit: 50,
  lockOnMatchStart: true,
  moderationEnabled: true,
  rateLimitMaxMessages: 5,
  rateLimitWindowSeconds: 10
});

function inferRole(participant, storedRole) {
  if (storedRole) {
    return storedRole;
  }

  return participant.accountId ? ROLES.REGISTERED_USER : ROLES.GUEST_USER;
}

/**
 * Create the chat policy service.
 * @param {{
 *   clock?: { now: () => Date },
 *   defaultPolicy?: Partial<typeof DEFAULT_CHAT_POLICY>
 * }} options
 */
export function createChatPolicyService({
  clock = { now: () => new Date() },
  defaultPolicy = {}
} = {}) {
  const policiesByLobbyId = new Map();
  const permissionsByLobbyId = new Map();

  function getPermissionMap(lobbyId) {
    return permissionsByLobbyId.get(lobbyId) ?? new Map();
  }

  return {
    clearLobby(lobbyId) {
      permissionsByLobbyId.delete(lobbyId);
      policiesByLobbyId.delete(lobbyId);
    },
    getLobbyPolicy(lobbyId) {
      return cloneChatValue({
        ...DEFAULT_CHAT_POLICY,
        ...defaultPolicy,
        ...(policiesByLobbyId.get(lobbyId) ?? {})
      });
    },
    resolveParticipationState({ lobbyId, participant }) {
      const storedState = getPermissionMap(lobbyId).get(participant.participantId) ?? {};
      const permission = storedState.permission ?? CHAT_PERMISSION_STATE.ALLOWED;

      return {
        canSendMessages: permission === CHAT_PERMISSION_STATE.ALLOWED,
        canViewHistory: permission !== CHAT_PERMISSION_STATE.BANNED,
        lobbyId,
        permission,
        playerId: participant.playerId ?? participant.accountId ?? participant.participantId,
        role: inferRole(participant, storedState.role),
        updatedAt: storedState.updatedAt ?? null
      };
    },
    setLobbyPolicy(lobbyId, overrides = {}) {
      const nextPolicy = {
        ...this.getLobbyPolicy(lobbyId),
        ...overrides
      };
      policiesByLobbyId.set(lobbyId, nextPolicy);
      return cloneChatValue(nextPolicy);
    },
    setParticipationPermission({
      lobbyId,
      participantId,
      permission,
      role,
      updatedAt = clock.now().toISOString()
    }) {
      if (!Object.values(CHAT_PERMISSION_STATE).includes(permission)) {
        throw new Error(`Unsupported chat permission state: ${permission}`);
      }

      const permissionMap = getPermissionMap(lobbyId);
      const nextState = {
        permission,
        role: role ?? null,
        updatedAt
      };
      permissionMap.set(participantId, nextState);
      permissionsByLobbyId.set(lobbyId, permissionMap);
      return cloneChatValue({
        participantId,
        ...nextState
      });
    }
  };
}
