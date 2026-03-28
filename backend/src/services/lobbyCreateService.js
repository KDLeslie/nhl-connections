/* Purpose: Orchestrate UC-17 private-lobby creation, settings validation, and idempotent replay behavior. */
import { createHash } from 'node:crypto';
import {
  DEFAULT_PRIVATE_LOBBY_SETTINGS,
  LOBBY_ALLOWED_RULE_VARIANTS,
  LOBBY_LIMITS
} from '../config/lobby.js';
import {
  createInviteCredentialRecord,
  createLobbyParticipant,
  createPrivateLobbyRecord,
  normalizeLobbySettings
} from '../models/lobby.js';
import { LOBBY_ERROR_CODES, LOBBY_PARTICIPANT_ROLES } from '../types/lobby.js';

function createFieldError(field, reason, message) {
  return {
    field,
    message,
    reason
  };
}

/**
 * Create the private-lobby create service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   inviteCodeService: ReturnType<import('./inviteCodeService.js').createInviteCodeService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyIdService: ReturnType<import('./lobbyIdService.js').createLobbyIdService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null
 * }} options
 */
export function createLobbyCreateService({
  clock,
  errorCatalog,
  inviteCodeService,
  lobbyEventsPublisher,
  lobbyIdService,
  lobbyRepository,
  prematchPowerupLoadoutService = null
}) {
  function buildFingerprint(settings) {
    return createHash('sha256')
      .update(
        JSON.stringify({
          matchTimerMinutes: settings.matchTimerMinutes,
          maxPlayers: settings.maxPlayers,
          ruleVariants: [...settings.ruleVariants].sort(),
          turnTimerSeconds: settings.turnTimerSeconds
        })
      )
      .digest('hex');
  }

  function validateSettings(settings) {
    const fieldErrors = [];

    if (
      !Number.isInteger(settings.maxPlayers) ||
      settings.maxPlayers < LOBBY_LIMITS.maxPlayers.minimum ||
      settings.maxPlayers > LOBBY_LIMITS.maxPlayers.maximum
    ) {
      fieldErrors.push(
        createFieldError(
          'settings.maxPlayers',
          'out_of_bounds',
          `maxPlayers must be between ${LOBBY_LIMITS.maxPlayers.minimum} and ${LOBBY_LIMITS.maxPlayers.maximum}.`
        )
      );
    }

    if (
      !Number.isInteger(settings.turnTimerSeconds) ||
      settings.turnTimerSeconds < LOBBY_LIMITS.turnTimerSeconds.minimum ||
      settings.turnTimerSeconds > LOBBY_LIMITS.turnTimerSeconds.maximum
    ) {
      fieldErrors.push(
        createFieldError(
          'settings.turnTimerSeconds',
          'out_of_bounds',
          `turnTimerSeconds must be between ${LOBBY_LIMITS.turnTimerSeconds.minimum} and ${LOBBY_LIMITS.turnTimerSeconds.maximum}.`
        )
      );
    }

    if (
      !Number.isInteger(settings.matchTimerMinutes) ||
      settings.matchTimerMinutes < LOBBY_LIMITS.matchTimerMinutes.minimum ||
      settings.matchTimerMinutes > LOBBY_LIMITS.matchTimerMinutes.maximum
    ) {
      fieldErrors.push(
        createFieldError(
          'settings.matchTimerMinutes',
          'out_of_bounds',
          `matchTimerMinutes must be between ${LOBBY_LIMITS.matchTimerMinutes.minimum} and ${LOBBY_LIMITS.matchTimerMinutes.maximum}.`
        )
      );
    }

    if (!Array.isArray(settings.ruleVariants)) {
      fieldErrors.push(
        createFieldError(
          'settings.ruleVariants',
          'invalid_type',
          'ruleVariants must be provided as an array when specified.'
        )
      );
    } else {
      if (settings.ruleVariants.length > LOBBY_LIMITS.maxRuleVariants) {
        fieldErrors.push(
          createFieldError(
            'settings.ruleVariants',
            'too_many_values',
            `ruleVariants may contain at most ${LOBBY_LIMITS.maxRuleVariants} values.`
          )
        );
      }

      const unsupportedVariants = settings.ruleVariants.filter(
        (value) => !LOBBY_ALLOWED_RULE_VARIANTS.includes(value)
      );
      if (unsupportedVariants.length > 0) {
        fieldErrors.push(
          createFieldError(
            'settings.ruleVariants',
            'unsupported_value',
            `Unsupported ruleVariants: ${unsupportedVariants.join(', ')}.`
          )
        );
      }
    }

    if (fieldErrors.length > 0) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_SETTINGS, {
        fieldErrors
      });
    }
  }

  return {
    buildFingerprint,
    createLobby({ authenticatedSession, idempotencyKey = null, settings: requestedSettings }) {
      const settings = normalizeLobbySettings(requestedSettings ?? DEFAULT_PRIVATE_LOBBY_SETTINGS);
      const rawRuleVariants = requestedSettings?.ruleVariants;
      validateSettings(
        rawRuleVariants !== undefined && !Array.isArray(rawRuleVariants)
          ? {
              ...settings,
              ruleVariants: rawRuleVariants
            }
          : settings
      );

      const requestFingerprint = buildFingerprint(settings);
      const now = clock.now();
      const keyedAttempt = lobbyRepository.findCreationAttemptByIdempotencyKey({
        currentTime: now,
        idempotencyKey,
        requesterAccountId: authenticatedSession.accountId,
        windowSeconds: LOBBY_LIMITS.idempotencyWindowSeconds
      });

      if (keyedAttempt) {
        if (keyedAttempt.requestFingerprint !== requestFingerprint) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.DUPLICATE_REQUEST);
        }

        return lobbyRepository.getLobby(keyedAttempt.resultLobbyId);
      }

      const fingerprintAttempt = lobbyRepository.findCreationAttemptByFingerprint({
        currentTime: now,
        requestFingerprint,
        requesterAccountId: authenticatedSession.accountId,
        windowSeconds: LOBBY_LIMITS.idempotencyWindowSeconds
      });

      if (fingerprintAttempt) {
        return lobbyRepository.getLobby(fingerprintAttempt.resultLobbyId);
      }

      let lobbyId;
      try {
        lobbyId = lobbyIdService.generateUniqueLobbyId({
          exists: (candidateLobbyId) => lobbyRepository.exists(candidateLobbyId)
        });
      } catch {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_ID_COLLISION);
      }

      const hostParticipant = createLobbyParticipant({
        accountId: authenticatedSession.accountId,
        canInvite: true,
        joinedAt: now.toISOString(),
        participantId: `participant-${lobbyId}-host`,
        playerLabel: authenticatedSession.accountId,
        playerId: `account:${authenticatedSession.accountId}`,
        role: LOBBY_PARTICIPANT_ROLES.HOST
      });
      const inviteCredential = inviteCodeService.createInviteCredential({
        lobbyId
      });
      const lobby = createPrivateLobbyRecord({
        createdAt: now.toISOString(),
        hostAccountId: authenticatedSession.accountId,
        hostParticipant,
        inviteCredential: createInviteCredentialRecord(inviteCredential),
        lobbyId,
        settings
      });

      lobbyRepository.createLobby(lobby);
      prematchPowerupLoadoutService?.ensureSetupSession({
        matchId: lobbyId,
        participantId: hostParticipant.playerId,
        participantRole: 'registered_user'
      });
      lobbyRepository.storeCreationAttempt({
        createdAt: now.toISOString(),
        idempotencyKey,
        requestFingerprint,
        requesterAccountId: authenticatedSession.accountId,
        resultLobbyId: lobbyId
      });
      lobbyEventsPublisher.publish({
        eventType: 'lobby.created',
        lobbyId,
        payload: {
          graceWindowSeconds: LOBBY_LIMITS.graceWindowSeconds,
          hostParticipantId: hostParticipant.participantId,
          inviteCode: inviteCredential.inviteCode,
          lobbyId,
          settings,
          status: lobby.status
        }
      });

      return lobbyRepository.getLobby(lobbyId);
    }
  };
}
