/* Purpose: Enforce UC-13 participant-only access for in-match powerup list, activation, and resync APIs. */
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { PRIVATE_LOBBY_POWERUP_OPTIONS } from '../../config/lobby.js';
import { ROLES } from '../../security/roles.js';

function readHeader(request, headerName) {
  const value = request.headers[headerName];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Create participant guard middleware for UC-13 powerup routes.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>,
 *   matchRuntimeService?: ReturnType<import('../../services/validation/matchRuntimeService.js').createMatchRuntimeService> | null,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createMatchPowerupRequireParticipant({
  authenticatedSessionModel,
  guestSessionModel,
  matchPowerupActivationService,
  matchRuntimeService = null,
  sessionPresenceService = null
}) {
  function resolveRegisteredSession(request) {
    const sessionId = readHeader(request, 'x-session-id');
    if (!sessionId) {
      return null;
    }

    const session = authenticatedSessionModel.findById(sessionId);
    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_AUTHENTICATION_REQUIRED',
        message: 'A valid active session is required for in-match powerups.',
        status: 401
      });
    }

    if (session.role === ROLES.ADMIN) {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
        message: 'Administrators cannot activate participant-scoped in-match powerups.',
        status: 403
      });
    }

    if (session.role !== ROLES.REGISTERED_USER) {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
        message: 'Only match participants can access in-match powerups.',
        status: 403
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    return {
      accountId: refreshedSession.accountId,
      participantId: `account:${refreshedSession.accountId}`,
      participantRole: ROLES.REGISTERED_USER,
      role: ROLES.REGISTERED_USER
    };
  }

  function resolveGuestSession(request) {
    const playerRole = readHeader(request, 'x-player-role');
    const guestSessionId = readHeader(request, 'x-guest-session-id');

    if (!playerRole && !guestSessionId) {
      return null;
    }

    const guestSession = guestSessionId ? guestSessionModel.findById(guestSessionId) : null;
    if (
      playerRole !== ROLES.GUEST_USER ||
      !guestSession ||
      guestSession.status !== GUEST_SESSION_STATUS.ACTIVE
    ) {
      throw new ApiError({
        errorCode: 'MATCH_POWERUP_AUTHENTICATION_REQUIRED',
        message: 'An active guest session is required for in-match powerups.',
        status: 401
      });
    }

    return {
      guestSessionId: guestSession.guestSessionId,
      participantId: `guest:${guestSession.guestSessionId}`,
      participantRole: ROLES.GUEST_USER,
      role: ROLES.GUEST_USER
    };
  }

  function shouldTrustRequestedParticipantId({
    actor,
    matchId,
    requestedParticipantId
  }) {
    if (
      !requestedParticipantId ||
      !matchRuntimeService ||
      typeof matchRuntimeService.authorizeParticipantActor !== 'function'
    ) {
      return false;
    }

    try {
      matchRuntimeService.authorizeParticipantActor({
        actor: {
          accountId: actor.accountId ?? null,
          guestSessionId: actor.guestSessionId ?? null,
          role: actor.role
        },
        matchId,
        participantId: requestedParticipantId
      });
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return false;
      }

      if (error instanceof ApiError && error.status === 403) {
        throw new ApiError({
          errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
          message: 'Only the assigned match participant may access this powerup context.',
          status: 403
        });
      }

      throw error;
    }
  }

  function seedPowerupRuntimeFromMatchRuntime(matchId) {
    if (
      !matchRuntimeService ||
      typeof matchRuntimeService.getMatch !== 'function' ||
      typeof matchPowerupActivationService.seedMatch !== 'function'
    ) {
      return false;
    }

    const existingPowerupRuntime =
      typeof matchPowerupActivationService.getDebugSnapshot === 'function'
        ? matchPowerupActivationService.getDebugSnapshot({ matchId })
        : null;
    if (existingPowerupRuntime) {
      return false;
    }

    const runtimeMatch = matchRuntimeService.getMatch(matchId);
    if (!runtimeMatch || !Array.isArray(runtimeMatch.participants) || runtimeMatch.participants.length === 0) {
      return false;
    }

    const privateLobbyPowerupOptionById = new Map(
      PRIVATE_LOBBY_POWERUP_OPTIONS.map((powerupOption) => [powerupOption.powerupId, powerupOption])
    );

    function resolvePrivateLobbyPowerupRules(powerupId) {
      switch (powerupId) {
        case 'block':
          return {
            requiresTarget: true,
            timingWindowType: 'custom_powerup_window'
          };
        case 'speed_up':
          return {
            requiresTarget: false,
            timingWindowType: 'custom_powerup_window'
          };
        default:
          return {
            requiresTarget: false,
            timingWindowType: 'default_active_turn'
          };
      }
    }

    function buildSeededPowerupsForParticipant(matchParticipant) {
      const selectedPowerupIds = Array.isArray(matchParticipant?.selectedPowerupIds)
        ? matchParticipant.selectedPowerupIds
        : [];
      if (selectedPowerupIds.length === 0) {
        return [];
      }

      const selectedCountsByPowerupId = new Map();
      for (const selectedPowerupId of selectedPowerupIds) {
        if (typeof selectedPowerupId !== 'string' || selectedPowerupId.trim().length === 0) {
          continue;
        }

        const normalizedPowerupId = selectedPowerupId.trim();
        selectedCountsByPowerupId.set(
          normalizedPowerupId,
          (selectedCountsByPowerupId.get(normalizedPowerupId) ?? 0) + 1
        );
      }

      return [...selectedCountsByPowerupId.entries()].map(([powerupId, remainingUses]) => {
        const option =
          runtimeMatch.matchMode === 'private_lobby'
            ? privateLobbyPowerupOptionById.get(powerupId) ?? null
            : null;
        const powerupRules = resolvePrivateLobbyPowerupRules(powerupId);
        const displayName =
          typeof option?.displayName === 'string' && option.displayName.trim().length > 0
            ? option.displayName.trim()
            : powerupId;
        const effectSummary =
          typeof option?.description === 'string' && option.description.trim().length > 0
            ? option.description.trim()
            : `${displayName} activated.`;

        return {
          conflictGroup: null,
          customTimingWindowOpen: false,
          displayName,
          effectSummary,
          powerupId,
          remainingUses,
          requiresGraphValidation: false,
          requiresTarget: powerupRules.requiresTarget,
          timingWindowType: powerupRules.timingWindowType,
          validTargetParticipantIds: null
        };
      });
    }

    const participantIds = runtimeMatch.participants
      .map((participant) => participant?.participantId)
      .filter((participantId) => typeof participantId === 'string' && participantId.trim().length > 0)
      .map((participantId) => participantId.trim());
    if (participantIds.length === 0) {
      return false;
    }
    const powerupsByParticipant = Object.fromEntries(
      runtimeMatch.participants
        .filter(
          (participant) =>
            typeof participant?.participantId === 'string' && participant.participantId.trim().length > 0
        )
        .map((participant) => [
          participant.participantId.trim(),
          buildSeededPowerupsForParticipant(participant)
        ])
    );

    const turnTimerSeconds = Number(runtimeMatch.turnTimerSeconds);
    const turnTimerRemainingMs =
      Number.isFinite(turnTimerSeconds) && turnTimerSeconds > 0
        ? Math.round(turnTimerSeconds * 1000)
        : 30_000;

    matchPowerupActivationService.seedMatch({
      currentTurnOwnerParticipantId: runtimeMatch.activeTurnParticipantId ?? participantIds[0],
      matchId,
      matchStateAllowsPowerups: runtimeMatch.status === 'active',
      participants: participantIds,
      powerupsByParticipant,
      state: {},
      stateVersion: 0,
      turnTimerRemainingMs
    });

    return true;
  }

  return (request, _response, next) => {
    try {
      const actor = resolveRegisteredSession(request) ?? resolveGuestSession(request);
      if (!actor) {
        throw new ApiError({
          errorCode: 'MATCH_POWERUP_AUTHENTICATION_REQUIRED',
          message: 'Sign in or start a guest session before using in-match powerups.',
          status: 401
        });
      }

      const matchId = request.params.matchId;
      const requestedParticipantId = readHeader(request, 'x-match-participant-id');
      const includeRequestedParticipantId = shouldTrustRequestedParticipantId({
        actor,
        matchId,
        requestedParticipantId
      });
      const participantCandidates = [
        ...(includeRequestedParticipantId ? [requestedParticipantId] : []),
        actor.participantId
      ];

      const resolvedParticipantId = participantCandidates.find((participantId) =>
        matchPowerupActivationService.hasMatchParticipant({
          matchId,
          participantId
        })
      );
      const hydratedParticipantId =
        resolvedParticipantId ??
        (() => {
          if (!seedPowerupRuntimeFromMatchRuntime(matchId)) {
            return null;
          }

          return (
            participantCandidates.find((participantId) =>
              matchPowerupActivationService.hasMatchParticipant({
                matchId,
                participantId
              })
            ) ?? null
          );
        })();
      if (!hydratedParticipantId) {
        throw new ApiError({
          errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
          message: 'Only the assigned match participant may access this powerup context.',
          status: 403
        });
      }

      request.matchPowerupParticipant = {
        ...actor,
        participantId: hydratedParticipantId
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
