/* Purpose: Normalize lobby settings and construct stable in-memory lobby records for UC-17. */
import { DEFAULT_PRIVATE_LOBBY_SETTINGS } from "../config/lobby.js";
import {
  INVITE_CREDENTIAL_STATUS,
  LOBBY_PARTICIPANT_ROLES,
  LOBBY_STATUS,
  LOBBY_VISIBILITY,
} from "../types/lobby.js";

/**
 * Merge optional settings with the default private-lobby configuration.
 * @param {Record<string, unknown> | undefined} settings
 */
export function normalizeLobbySettings(settings) {
  return {
    maxPlayers: Number(
      settings?.maxPlayers ?? DEFAULT_PRIVATE_LOBBY_SETTINGS.maxPlayers,
    ),
    powerupSlotsPerPlayer: Number(
      settings?.powerupSlotsPerPlayer ??
        DEFAULT_PRIVATE_LOBBY_SETTINGS.powerupSlotsPerPlayer,
    ),
    turnTimerSeconds: Number(
      settings?.turnTimerSeconds ??
        DEFAULT_PRIVATE_LOBBY_SETTINGS.turnTimerSeconds,
    ),
  };
}

/* Purpose: Normalize lobby data into a UC-05 join-ready view shared across private and random flows. */

/**
 * Create a join-ready lobby view.
 * @param {{
 *   lobbyId: string,
 *   participantIds: string[],
 *   settings: Record<string, unknown>,
 *   status: string
 * }} options
 */
export function createJoinLobby({ lobbyId, participantIds, settings, status }) {
  return {
    lobbyId,
    participantIds: [...participantIds],
    settings: structuredClone(settings),
    status,
  };
}

/**
 * Create a participant snapshot for a private lobby.
 * @param {{
 *   accountId?: string | null,
 *   canInvite?: boolean,
 *   joinedAt: string,
 *   participantId: string,
 *   playerLabel: string,
 *   playerId?: string | null,
 *   role: 'host' | 'invited',
 *   removedAt?: string | null
 * }} options
 */
export function createLobbyParticipant({
  accountId = null,
  canInvite = false,
  joinedAt,
  participantId,
  playerLabel,
  playerId = null,
  selectedPowerupIds = [],
  role,
  removedAt = null,
}) {
  return {
    accountId,
    canInvite,
    joinedAt,
    participantId,
    playerLabel,
    playerId,
    selectedPowerupIds: Array.isArray(selectedPowerupIds)
      ? selectedPowerupIds
          .filter(
            (value) => typeof value === "string" && value.trim().length > 0,
          )
          .map((value) => value.trim())
      : [],
    removedAt,
    role,
  };
}

/**
 * Create the persisted invite credential snapshot for a lobby.
 * @param {{
 *   expiresAt: string,
 *   inviteCode: string,
 *   inviteLink: string,
 *   lobbyId: string,
 *   regeneratedAt?: string | null,
 *   regeneratedByParticipantId?: string | null,
 *   status?: 'active' | 'expired' | 'invalidated'
 * }} options
 */
export function createInviteCredentialRecord({
  expiresAt,
  inviteCode,
  inviteLink,
  lobbyId,
  regeneratedAt = null,
  regeneratedByParticipantId = null,
  status = INVITE_CREDENTIAL_STATUS.ACTIVE,
}) {
  return {
    expiresAt,
    inviteCode,
    inviteLink,
    lobbyId,
    regeneratedAt,
    regeneratedByParticipantId,
    status,
  };
}

/**
 * Construct a private-lobby record with a single host participant and invite credential.
 * @param {{
 *   createdAt: string,
 *   hostAccountId: string,
 *   hostParticipant: ReturnType<typeof createLobbyParticipant>,
 *   inviteCredential: ReturnType<typeof createInviteCredentialRecord>,
 *   lobbyId: string,
 *   settings: ReturnType<typeof normalizeLobbySettings>,
 *   visibility?: 'private' | 'public'
 * }} options
 */
export function createPrivateLobbyRecord({
  allowLateJoin = false,
  createdAt,
  hostAccountId,
  hostParticipant,
  inviteCredential,
  lobbyId,
  settings,
  visibility = LOBBY_VISIBILITY.PRIVATE,
}) {
  return {
    allowLateJoin,
    connectedAt: null,
    createdAt,
    graceWindowExpiresAt: null,
    graceWindowStartedAt: null,
    hostAccountId,
    hostParticipantId: hostParticipant.participantId,
    inviteCode: inviteCredential.inviteCode,
    inviteCredentials: [inviteCredential],
    inviteExpiresAt: inviteCredential.expiresAt,
    inviteLink: inviteCredential.inviteLink,
    lobbyId,
    matchStartedAt: null,
    participants: [hostParticipant],
    settings,
    status: LOBBY_STATUS.PENDING,
    visibility,
  };
}

/**
 * Return true when a participant is the current host entry.
 * @param {{ participantId: string, role: string }} participant
 * @param {{ hostParticipantId: string }} lobby
 */
export function isHostParticipant(participant, lobby) {
  return (
    participant.role === LOBBY_PARTICIPANT_ROLES.HOST &&
    participant.participantId === lobby.hostParticipantId
  );
}
