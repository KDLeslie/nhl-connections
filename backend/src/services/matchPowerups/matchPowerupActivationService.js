/* Purpose: Orchestrate UC-13/UC-14 list, activate, consumption finalization, and reconnect flows using authoritative runtime state. */
import { randomUUID } from 'node:crypto';
import { createAuthoritativePowerupStateChange } from '../../models/matchPowerups/authoritativePowerupStateChange.js';
import { createMatchPowerupActivationRequest } from '../../models/matchPowerups/matchPowerupActivationRequest.js';
import { createParticipantRealtimeState } from '../../models/matchPowerups/participantRealtimeState.js';
import { createPowerupActivationOutcome } from '../../models/matchPowerups/powerupActivationOutcome.js';

function clonePowerupDefinition(input) {
  return {
    conflictGroup: input.conflictGroup ?? null,
    customTimingWindowOpen: input.customTimingWindowOpen === true,
    displayName: input.displayName,
    effectSummary: input.effectSummary,
    powerupId: input.powerupId,
    remainingUses: input.remainingUses,
    requiresGraphValidation: input.requiresGraphValidation === true,
    requiresTarget: input.requiresTarget === true,
    timingWindowType: input.timingWindowType ?? 'default_active_turn',
    validTargetParticipantIds: Array.isArray(input.validTargetParticipantIds)
      ? [...input.validTargetParticipantIds]
      : null
  };
}

function toConflictBody({ activationRequestId }) {
  return {
    activationRequestId,
    message:
      'Another valid activation was accepted first. This conflicting request was not applied.',
    outcome: 'rejected_conflict',
    reason: 'first_valid_server_received'
  };
}

function resolveRejectedStatus(outcome) {
  if (outcome === 'rejected_target' || outcome === 'rejected_apply_validation') {
    return 422;
  }

  return 409;
}

function cloneStoredResult(result) {
  return {
    ...result,
    ...(result.activationOutcome ? { activationOutcome: structuredClone(result.activationOutcome) } : {}),
    body: structuredClone(result.body),
    ...(result.stateChange ? { stateChange: structuredClone(result.stateChange) } : {})
  };
}

function readOptionalActivationRequestId(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeOptionalString(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBlockCriterionTarget(target) {
  if (!target || typeof target !== 'object') {
    return null;
  }

  const criterionType = normalizeOptionalString(target.criterionType);
  const criterionValue = normalizeOptionalString(target.criterionValue);
  if (!criterionType || !criterionValue) {
    return null;
  }

  if (criterionType !== 'team' && criterionType !== 'year') {
    return null;
  }

  return {
    criterionType,
    criterionValue
  };
}

/**
 * Create the UC-13/UC-14 activation orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   blockTargetCatalogResolver?: (() => {
 *     teamOptions: string[],
 *     yearOptions: string[]
 *   } | null) | null,
 *   matchRuntimeService?: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService> | null,
 *   matchPowerupAvailabilityService: ReturnType<import('./matchPowerupAvailabilityService.js').createMatchPowerupAvailabilityService>,
 *   matchPowerupGateway: ReturnType<import('../../realtime/matchPowerupGateway.js').createMatchPowerupGateway>,
 *   listTeamsResolver?: ((options: {
 *     matchId: string,
 *     participantId: string,
 *     powerupId: string
 *   }) => {
 *     currentPlayerDisplayName: string,
 *     currentPlayerId: string,
 *     generatedAt: string,
 *     teams: Array<{ seasonLabel: string, teamDisplayName: string | null, teamId: string }>
 *   } | null) | null,
 *   opponentPowerupUsageService?: ReturnType<import('./opponentPowerupUsageService.js').createOpponentPowerupUsageService> | null,
 *   powerupFeedbackService?: ReturnType<import('./powerupFeedbackService.js').createPowerupFeedbackService> | null,
 *   matchPowerupResyncService: ReturnType<import('./matchPowerupResyncService.js').createMatchPowerupResyncService>,
 *   matchPowerupValidationService: ReturnType<import('./matchPowerupValidationService.js').createMatchPowerupValidationService>,
 *   powerupConflictPolicy: ReturnType<import('./powerupConflictPolicy.js').createPowerupConflictPolicy>,
 *   powerupStateVersionService: ReturnType<import('./powerupStateVersionService.js').createPowerupStateVersionService>,
 *   getTurnTimerService?: (() => ReturnType<import('../turnTimerService.js').createTurnTimerService> | null) | null,
 *   turnTimerService?: ReturnType<import('../turnTimerService.js').createTurnTimerService> | null,
 *   turnChannel?: {
 *     publishTurnAdvance: (options: { matchId: string, payload: Record<string, unknown> }) => unknown,
 *     publishTurnPause: (options: { matchId: string, payload: Record<string, unknown> }) => unknown,
 *     publishTurnState: (options: { matchId: string, payload: Record<string, unknown> }) => unknown
 *   } | null
 * }} options
 */
export function createMatchPowerupActivationService({
  blockTargetCatalogResolver = null,
  clock,
  listTeamsResolver = null,
  matchRuntimeService = null,
  matchPowerupAvailabilityService,
  matchPowerupGateway,
  opponentPowerupUsageService = null,
  powerupFeedbackService = null,
  matchPowerupResyncService,
  matchPowerupValidationService,
  powerupConflictPolicy,
  powerupStateVersionService,
  getTurnTimerService = null,
  turnTimerService = null,
  turnChannel = null
}) {
  const matchRuntimeById = new Map();

  function readTurnTimerService() {
    return typeof getTurnTimerService === 'function' ? getTurnTimerService() : turnTimerService;
  }

  function findMatchRuntime(matchId) {
    return matchRuntimeById.get(matchId) ?? null;
  }

  function findParticipantPowerup(matchRuntime, participantId, powerupId) {
    return matchRuntime.powerupsByParticipant.get(participantId)?.get(powerupId) ?? null;
  }

  function getInventoryMeta(matchRuntime, participantId, powerupId) {
    return matchRuntime.powerupInventoryMetaByParticipant.get(participantId)?.get(powerupId) ?? null;
  }

  function setInventoryMeta({
    matchRuntime,
    participantId,
    powerupId,
    lastOutcome
  }) {
    const participantMeta =
      matchRuntime.powerupInventoryMetaByParticipant.get(participantId) ?? new Map();
    participantMeta.set(powerupId, {
      lastOutcome,
      lastUpdatedAt: clock.now().toISOString()
    });
    matchRuntime.powerupInventoryMetaByParticipant.set(participantId, participantMeta);
  }

  function buildPlayerMessage({
    outcome,
    remainingUsesCurrent = null,
    remainingUsesAfter = null
  }) {
    switch (outcome) {
      case 'consumed':
        return `Powerup use finalized and consumed. Remaining uses: ${remainingUsesAfter}.`;
      case 'rejected_no_uses':
        return `Powerup exhausted. No use was consumed. Remaining uses: ${remainingUsesCurrent}.`;
      case 'rejected_apply_validation':
        return `Powerup validation failed at apply-time. No use was consumed. Remaining uses: ${remainingUsesCurrent}.`;
      case 'rolled_back_after_failure':
        return `Powerup effect was rolled back after a finalization failure. Remaining uses stay at ${remainingUsesCurrent}.`;
      case 'rejected_timing':
        return 'That powerup cannot be used right now.';
      case 'rejected_target':
        return 'That target is not valid for this powerup right now.';
      case 'rejected_conflict':
        return 'Another valid activation was accepted first.';
      default:
        return 'Powerup activation is unavailable in the current match state.';
    }
  }

  function resolveAffectedParticipantIds({ matchRuntime, participantId, target }) {
    const affected = new Set([participantId]);

    if (target && typeof target.participantId === 'string') {
      affected.add(target.participantId);
    }

    if (affected.size === 1) {
      for (const participant of matchRuntime.participants) {
        affected.add(participant);
      }
    }

    return [...affected];
  }

  function setConnectionState({
    connectionState,
    matchRuntime,
    participantId,
    resyncRequired
  }) {
    const previous =
      matchRuntime.participantRealtimeState.get(participantId) ??
      createParticipantRealtimeState({
        connectionState: 'connected',
        lastConnectionChangeAt: clock.now().toISOString(),
        lastDeliveredStateVersion: matchRuntime.stateVersion,
        matchId: matchRuntime.matchId,
        participantId,
        resyncRequired: false
      });

    matchRuntime.participantRealtimeState.set(
      participantId,
      createParticipantRealtimeState({
        connectionState,
        lastConnectionChangeAt: clock.now().toISOString(),
        lastDeliveredStateVersion: previous.lastDeliveredStateVersion,
        matchId: matchRuntime.matchId,
        participantId,
        resyncRequired
      })
    );
  }

  function updateRealtimeDeliveryAfterAccept({
    affectedParticipantIds,
    matchRuntime,
    nextVersion
  }) {
    for (const participantId of matchRuntime.participants) {
      const currentRealtimeState =
        matchRuntime.participantRealtimeState.get(participantId) ??
        createParticipantRealtimeState({
          connectionState: 'connected',
          lastConnectionChangeAt: clock.now().toISOString(),
          lastDeliveredStateVersion: matchRuntime.stateVersion,
          matchId: matchRuntime.matchId,
          participantId,
          resyncRequired: false
        });

      const isAffected = affectedParticipantIds.includes(participantId);
      if (!isAffected) {
        continue;
      }

      if (currentRealtimeState.connectionState === 'temporarily_disconnected') {
        matchRuntime.participantRealtimeState.set(
          participantId,
          createParticipantRealtimeState({
            connectionState: currentRealtimeState.connectionState,
            lastConnectionChangeAt: currentRealtimeState.lastConnectionChangeAt,
            lastDeliveredStateVersion: currentRealtimeState.lastDeliveredStateVersion,
            matchId: matchRuntime.matchId,
            participantId,
            resyncRequired: true
          })
        );
        continue;
      }

      matchRuntime.participantRealtimeState.set(
        participantId,
        createParticipantRealtimeState({
          connectionState: currentRealtimeState.connectionState,
          lastConnectionChangeAt: currentRealtimeState.lastConnectionChangeAt,
          lastDeliveredStateVersion: nextVersion,
          matchId: matchRuntime.matchId,
          participantId,
          resyncRequired: false
        })
      );
    }
  }

  function resolveTurnTimerRemainingMs({ authoritativeMatch, fallbackMs }) {
    const turnTimerSeconds = Number(authoritativeMatch?.turnTimerSeconds);
    if (Number.isInteger(turnTimerSeconds) && turnTimerSeconds > 0) {
      return turnTimerSeconds * 1000;
    }

    return fallbackMs;
  }

  function resolveConfiguredTurnDurationMs(authoritativeMatch) {
    const turnTimerSeconds = Number(authoritativeMatch?.turnTimerSeconds);
    return Number.isInteger(turnTimerSeconds) && turnTimerSeconds > 0
      ? turnTimerSeconds * 1000
      : null;
  }

  function resolveAuthoritativeTimerState({ authoritativeMatch, fallbackMs, matchId }) {
    const activeTurnTimerService = readTurnTimerService();
    if (
      !activeTurnTimerService ||
      typeof activeTurnTimerService.ensureTurnTimer !== 'function' ||
      !authoritativeMatch ||
      typeof authoritativeMatch.turnId !== 'string'
    ) {
      return {
        remainingMs: resolveTurnTimerRemainingMs({
          authoritativeMatch,
          fallbackMs
        })
      };
    }

    return activeTurnTimerService.ensureTurnTimer({
      durationMilliseconds: resolveConfiguredTurnDurationMs(authoritativeMatch),
      matchId,
      turnId: authoritativeMatch.turnId
    });
  }

  function syncAuthoritativeTurnState(matchRuntime) {
    if (!matchRuntimeService || typeof matchRuntimeService.getMatch !== 'function') {
      return null;
    }

    const authoritativeMatch = matchRuntimeService.getMatch(matchRuntime.matchId);
    if (!authoritativeMatch) {
      return null;
    }

    if (
      matchRuntime.debugOverrideCurrentTurnOwnerParticipantId === null &&
      typeof authoritativeMatch.activeTurnParticipantId === 'string'
    ) {
      matchRuntime.currentTurnOwnerParticipantId = authoritativeMatch.activeTurnParticipantId;
    }
    if (matchRuntime.debugOverrideMatchStateAllowsPowerups === null) {
      matchRuntime.matchStateAllowsPowerups = authoritativeMatch.status === 'active';
    }
    if (matchRuntime.debugOverrideTurnTimerRemainingMs === null) {
      matchRuntime.turnTimerRemainingMs = resolveAuthoritativeTimerState({
        authoritativeMatch,
        fallbackMs: matchRuntime.turnTimerRemainingMs,
        matchId: matchRuntime.matchId
      }).remainingMs;
    }

    return authoritativeMatch;
  }

  function publishTurnState({ authoritativeMatch, matchId }) {
    if (!turnChannel || !authoritativeMatch || typeof turnChannel.publishTurnState !== 'function') {
      return;
    }

    const serverTimestamp = clock.now().toISOString();
    const timerState = resolveAuthoritativeTimerState({
      authoritativeMatch,
      fallbackMs: 30_000,
      matchId
    });
    const timerRemainingSeconds = Math.max(0, Math.ceil(timerState.remainingMs / 1000));

    const activePlayerName = resolveParticipantDisplayName({
      authoritativeMatch,
      participantId: authoritativeMatch.activeTurnParticipantId
    });

    turnChannel.publishTurnState({
      matchId,
      payload: {
        activePlayerId: authoritativeMatch.currentPlayerId,
        activePlayerName,
        currentParticipantId: authoritativeMatch.activeTurnParticipantId,
        matchId,
        mostRecentPlayer: authoritativeMatch.currentPlayerId,
        remainingMs: timerState.remainingMs,
        serverTimestamp,
        timerRemainingSeconds,
        turnId: authoritativeMatch.turnId
      }
    });
  }

  function publishTurnStateAndAdvance({
    authoritativeMatch,
    matchId,
    snapshotAfter
  }) {
    if (!turnChannel || !authoritativeMatch) {
      return;
    }

    const hasStatePublisher = typeof turnChannel.publishTurnState === 'function';
    const hasAdvancePublisher = typeof turnChannel.publishTurnAdvance === 'function';
    if (!hasStatePublisher || !hasAdvancePublisher) {
      return;
    }

    const serverTimestamp = clock.now().toISOString();
    publishTurnState({
      authoritativeMatch,
      matchId
    });
    turnChannel.publishTurnAdvance({
      matchId,
      payload: {
        nextParticipantId: snapshotAfter.nextParticipantId ?? null,
        paused: snapshotAfter.paused,
        skippedParticipantIds: snapshotAfter.skippedParticipantIds
      }
    });

    if (snapshotAfter.paused && typeof turnChannel.publishTurnPause === 'function') {
      turnChannel.publishTurnPause({
        matchId,
        payload: {
          activePlayerId: authoritativeMatch.currentPlayerId,
          matchId,
          serverTimestamp,
          statusMessage: 'Waiting for the active player to reconnect.',
          turnId: authoritativeMatch.turnId
        }
      });
    }
  }

  function resolveParticipantDisplayName({ authoritativeMatch, participantId }) {
    const participant = authoritativeMatch?.participants?.find(
      (candidate) => candidate?.participantId === participantId
    );
    return (
      normalizeOptionalString(participant?.displayName) ??
      normalizeOptionalString(participant?.playerLabel) ??
      participantId
    );
  }

  function buildEffectSummary({
    activatingParticipantDisplayName,
    selectedPowerup,
    target
  }) {
    if (selectedPowerup.powerupId === 'block') {
      const blockTarget = parseBlockCriterionTarget(target);
      if (blockTarget) {
        return `Blocked ${blockTarget.criterionType} "${blockTarget.criterionValue}" for the current turn.`;
      }
    }

    if (selectedPowerup.powerupId === 'speed_up') {
      return `${activatingParticipantDisplayName} reduced the current turn timer to 10 seconds.`;
    }

    if (selectedPowerup.powerupId === 'add_time') {
      return `${activatingParticipantDisplayName} reset the current turn timer to the full duration.`;
    }

    return selectedPowerup.effectSummary ?? `${selectedPowerup.displayName} activated.`;
  }

  function createRejection({
    activationRequest,
    matchRuntime,
    outcome,
    powerup,
    targetRequired,
    timingWindowType
  }) {
    const resolvedAt = clock.now().toISOString();
    const remainingUsesCurrent = powerup ? powerup.remainingUses : undefined;
    const playerMessage = buildPlayerMessage({
      outcome,
      remainingUsesCurrent
    });
    const activationOutcome = createPowerupActivationOutcome({
      activationOutcomeId: `outcome-${randomUUID()}`,
      activationRequestId: activationRequest.activationRequestId,
      appliedStateVersion: null,
      matchId: activationRequest.matchId,
      outcome,
      participantId: activationRequest.participantId,
      playerMessage,
      resolvedAt
    });

    const body = {
      activationRequestId: activationRequest.activationRequestId,
      message: activationOutcome.playerMessage,
      outcome,
      ...(powerup ? { powerupId: powerup.powerupId } : {}),
      ...(outcome === 'rejected_timing' ? { timingWindowType } : {}),
      ...(outcome === 'rejected_target' ? { targetRequired } : {}),
      ...((outcome === 'rejected_no_uses' || outcome === 'rejected_apply_validation') &&
      typeof remainingUsesCurrent === 'number'
        ? { remainingUsesCurrent }
        : {})
    };

    if (powerup) {
      setInventoryMeta({
        lastOutcome: outcome,
        matchRuntime,
        participantId: activationRequest.participantId,
        powerupId: powerup.powerupId
      });
    }

    matchPowerupGateway.publishActivationRejected({
      activationRequestId: activationRequest.activationRequestId,
      matchId: activationRequest.matchId,
      message: activationOutcome.playerMessage,
      outcome,
      recipientParticipantIds: [activationRequest.participantId]
    });

    const result = {
      activationOutcome,
      body,
      httpStatus: resolveRejectedStatus(outcome)
    };

    matchRuntime.finalizedByRequestId.set(activationRequest.activationRequestId, cloneStoredResult(result));
    return result;
  }

  function createInventorySnapshot({
    matchRuntime,
    participantId
  }) {
    const participantPowerups = matchRuntime.powerupsByParticipant.get(participantId) ?? new Map();
    const powerups = [...participantPowerups.values()].map((powerup) => {
      const meta = getInventoryMeta(matchRuntime, participantId, powerup.powerupId);
      return {
        lastOutcome: meta?.lastOutcome ?? 'none',
        lastUpdatedAt: meta?.lastUpdatedAt ?? clock.now().toISOString(),
        powerupId: powerup.powerupId,
        remainingUses: powerup.remainingUses
      };
    });

    return {
      matchId: matchRuntime.matchId,
      participantId,
      powerups
    };
  }

  function shouldForceApplyValidationFailure({
    matchRuntime,
    powerupId,
    target
  }) {
    if (target && target.forceApplyValidationFailure === true) {
      return true;
    }

    return matchRuntime.forcedApplyValidationFailurePowerupIds.has(powerupId);
  }

  function shouldForcePostApplyFailure({
    matchRuntime,
    powerupId,
    target
  }) {
    if (target && target.forcePostApplyFailure === true) {
      return true;
    }

    return matchRuntime.forcedPostApplyFailurePowerupIds.has(powerupId);
  }

  function readPartialEffectDetail({
    selectedPowerup,
    target
  }) {
    if (!target || target.forcePartialEffect !== true) {
      return null;
    }

    const appliedEffects =
      Array.isArray(target.appliedEffects) && target.appliedEffects.length > 0
        ? target.appliedEffects
        : [`${selectedPowerup.displayName} applied to the available in-match targets.`];
    const unappliedEffects =
      Array.isArray(target.unappliedEffects) && target.unappliedEffects.length > 0
        ? target.unappliedEffects
        : ['Some intended effects were blocked by current match constraints.'];

    return {
      appliedEffects,
      constraintReason:
        typeof target.constraintReason === 'string' && target.constraintReason.trim().length > 0
          ? target.constraintReason.trim()
          : 'current_match_constraints',
      unappliedEffects
    };
  }

  return {
    clearMatch({ matchId }) {
      if (typeof matchId !== 'string' || matchId.trim().length === 0) {
        return false;
      }

      const normalizedMatchId = matchId.trim();
      const deleted = matchRuntimeById.delete(normalizedMatchId);

      matchPowerupResyncService.clearMatch({
        matchId: normalizedMatchId
      });
      powerupConflictPolicy.clearMatch({
        matchId: normalizedMatchId
      });
      powerupStateVersionService.clearMatch({
        matchId: normalizedMatchId
      });
      matchPowerupGateway.clearMatch(normalizedMatchId);

      return deleted;
    },
    activatePowerup({
      activationRequestId = null,
      matchId,
      participantId,
      powerupId,
      requestSource = 'live_match_ui',
      target = null
    }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return {
          body: {
            errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can activate powerups for this match.'
          },
          httpStatus: 403
        };
      }
      let authoritativeMatch = syncAuthoritativeTurnState(matchRuntime);

      const resolvedActivationRequestId =
        readOptionalActivationRequestId(activationRequestId) ?? `activation-${randomUUID()}`;
      const replayedResult = matchRuntime.finalizedByRequestId.get(resolvedActivationRequestId);
      if (replayedResult) {
        return cloneStoredResult(replayedResult);
      }

      const selectedPowerup = findParticipantPowerup(matchRuntime, participantId, powerupId);
      const activationRequest = createMatchPowerupActivationRequest({
        activationRequestId: resolvedActivationRequestId,
        matchId,
        participantId,
        powerupId,
        requestedTarget: target,
        requestSource,
        requiresGraphValidation: selectedPowerup?.requiresGraphValidation === true,
        submittedAtServer: clock.now().toISOString()
      });

      if (!selectedPowerup) {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_match_state',
          powerup: null,
          targetRequired: false,
          timingWindowType: 'default_active_turn'
        });
      }

      const { availability, timingWindow } = matchPowerupAvailabilityService.evaluateAvailability({
        matchSnapshot: matchRuntime,
        participantId,
        powerup: selectedPowerup
      });

      if (availability.availabilityState === 'no_uses_remaining') {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_no_uses',
          powerup: selectedPowerup,
          targetRequired: selectedPowerup.requiresTarget,
          timingWindowType: timingWindow.windowType
        });
      }

      if (availability.availabilityState === 'timing_blocked') {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_timing',
          powerup: selectedPowerup,
          targetRequired: selectedPowerup.requiresTarget,
          timingWindowType: timingWindow.windowType
        });
      }

      if (availability.availabilityState === 'match_state_blocked') {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_match_state',
          powerup: selectedPowerup,
          targetRequired: selectedPowerup.requiresTarget,
          timingWindowType: timingWindow.windowType
        });
      }

      const targetEvaluation = matchPowerupValidationService.evaluateTarget({
        activationRequestId: activationRequest.activationRequestId,
        matchId,
        participantId,
        powerup: selectedPowerup,
        target
      });

      if (!targetEvaluation.targetValid) {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_target',
          powerup: selectedPowerup,
          targetRequired: targetEvaluation.targetRequired,
          timingWindowType: timingWindow.windowType
        });
      }

      const blockCriterionTarget =
        selectedPowerup.powerupId === 'block'
          ? parseBlockCriterionTarget(target)
          : null;
      if (selectedPowerup.powerupId === 'block' && !blockCriterionTarget) {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_target',
          powerup: selectedPowerup,
          targetRequired: true,
          timingWindowType: timingWindow.windowType
        });
      }

      if (
        shouldForceApplyValidationFailure({
          matchRuntime,
          powerupId: selectedPowerup.powerupId,
          target
        })
      ) {
        return createRejection({
          activationRequest,
          matchRuntime,
          outcome: 'rejected_apply_validation',
          powerup: selectedPowerup,
          targetRequired: targetEvaluation.targetRequired,
          timingWindowType: timingWindow.windowType
        });
      }

      const conflictEvaluation = powerupConflictPolicy.evaluateCandidate({
        conflictGroup: selectedPowerup.conflictGroup,
        matchId,
        requestedAt: activationRequest.submittedAtServer
      });

      if (!conflictEvaluation.allowed) {
        matchPowerupGateway.publishActivationRejected({
          activationRequestId: activationRequest.activationRequestId,
          matchId,
          message: buildPlayerMessage({ outcome: 'rejected_conflict' }),
          outcome: 'rejected_conflict',
          recipientParticipantIds: [participantId]
        });

        const result = {
          activationOutcome: createPowerupActivationOutcome({
            activationOutcomeId: `outcome-${randomUUID()}`,
            activationRequestId: activationRequest.activationRequestId,
            appliedStateVersion: null,
            matchId,
            outcome: 'rejected_conflict',
            participantId,
            playerMessage: buildPlayerMessage({ outcome: 'rejected_conflict' }),
            resolvedAt: clock.now().toISOString()
          }),
          body: toConflictBody({
            activationRequestId: activationRequest.activationRequestId
          }),
          httpStatus: 409
        };

        matchRuntime.finalizedByRequestId.set(activationRequest.activationRequestId, cloneStoredResult(result));
        return result;
      }

      const remainingUsesBefore = selectedPowerup.remainingUses;
      const nextVersion = powerupStateVersionService.advance({
        matchId
      });
      matchRuntime.stateVersion = nextVersion;

      const previousState = structuredClone(matchRuntime.state);
      matchRuntime.state = {
        ...matchRuntime.state,
        lastPowerupActivation: {
          activatedByParticipantId: participantId,
          powerupId: selectedPowerup.powerupId,
          status: 'tentative',
          target: target ? structuredClone(target) : null,
          version: nextVersion
        }
      };

      const affectedParticipantIds = resolveAffectedParticipantIds({
        matchRuntime,
        participantId,
        target
      });
      updateRealtimeDeliveryAfterAccept({
        affectedParticipantIds,
        matchRuntime,
        nextVersion
      });

      if (
        shouldForcePostApplyFailure({
          matchRuntime,
          powerupId: selectedPowerup.powerupId,
          target
        })
      ) {
        matchRuntime.state = {
          ...previousState,
          lastPowerupActivation: {
            activatedByParticipantId: participantId,
            powerupId: selectedPowerup.powerupId,
            status: 'rolled_back_after_failure',
            target: target ? structuredClone(target) : null,
            version: nextVersion
          }
        };

        const recoveryIncident = {
          alertStatus: 'dispatched',
          consumptionAttemptId: activationRequest.activationRequestId,
          failureStage: 'post_effect_pre_decrement',
          incidentLifecycleState: 'alert_dispatched',
          matchId,
          participantId,
          powerupId: selectedPowerup.powerupId,
          recoveryAction: 'rollback_effect',
          recoveryIncidentId: `recovery-${randomUUID()}`,
          resolvedAt: clock.now().toISOString()
        };
        matchRuntime.recoveryIncidents.push(recoveryIncident);

        const alert = {
          alertId: `alert-${randomUUID()}`,
          incidentId: recoveryIncident.recoveryIncidentId,
          matchId,
          message: `Powerup activation ${activationRequest.activationRequestId} rolled back after finalization failure.`,
          participantId,
          powerupId: selectedPowerup.powerupId,
          sentAt: clock.now().toISOString(),
          status: 'dispatched'
        };
        matchRuntime.operatorAlerts.push(alert);

        const playerMessage = buildPlayerMessage({
          outcome: 'rolled_back_after_failure',
          remainingUsesCurrent: remainingUsesBefore
        });

        setInventoryMeta({
          lastOutcome: 'rolled_back_after_failure',
          matchRuntime,
          participantId,
          powerupId: selectedPowerup.powerupId
        });

        matchPowerupResyncService.retainLatestSnapshot({
          matchId,
          retainedForParticipantIds: affectedParticipantIds,
          state: matchRuntime.state,
          stateVersion: nextVersion
        });

        matchPowerupGateway.publishConsumptionRolledBack({
          affectedParticipantIds,
          dispatchedAt: clock.now().toISOString(),
          matchId,
          message: playerMessage,
          participantId,
          powerupId: selectedPowerup.powerupId,
          recoveryAction: 'rollback_effect',
          remainingUsesCurrent: remainingUsesBefore,
          state: matchRuntime.state,
          stateVersion: nextVersion
        });

        const result = {
          activationOutcome: createPowerupActivationOutcome({
            activationOutcomeId: `outcome-${randomUUID()}`,
            activationRequestId: activationRequest.activationRequestId,
            appliedStateVersion: null,
            matchId,
            outcome: 'rolled_back_after_failure',
            participantId,
            playerMessage,
            resolvedAt: clock.now().toISOString()
          }),
          body: {
            activationRequestId: activationRequest.activationRequestId,
            message: playerMessage,
            outcome: 'rolled_back_after_failure',
            powerupId: selectedPowerup.powerupId,
            recoveryAction: 'rollback_effect',
            remainingUsesCurrent: remainingUsesBefore
          },
          httpStatus: 409
        };

        matchRuntime.finalizedByRequestId.set(activationRequest.activationRequestId, cloneStoredResult(result));
        return result;
      }

      if (selectedPowerup.powerupId === 'block' && authoritativeMatch && matchRuntimeService) {
        const existingPolicies = authoritativeMatch.blockedPlayerPolicies ?? [];
        const activatingParticipantDisplayName = resolveParticipantDisplayName({
          authoritativeMatch,
          participantId
        });
        const nextPolicies = existingPolicies.filter(
          (policy) => !policy.turnId || policy.turnId === authoritativeMatch.turnId
        );
        nextPolicies.push({
          blockedCriterionType: blockCriterionTarget.criterionType,
          blockedCriterionValue: blockCriterionTarget.criterionValue,
          blockingOpponentDisplayName: activatingParticipantDisplayName,
          participantId: authoritativeMatch.activeTurnParticipantId,
          turnId: authoritativeMatch.turnId
        });
        matchRuntimeService.setBlockedPlayerPolicies(matchId, nextPolicies);
        authoritativeMatch = syncAuthoritativeTurnState(matchRuntime);
      }

      if (
        selectedPowerup.powerupId === 'add_time' &&
        authoritativeMatch &&
        readTurnTimerService() &&
        typeof readTurnTimerService().setTurnTimer === 'function'
      ) {
        const timerState = readTurnTimerService().setTurnTimer({
          durationMilliseconds: resolveConfiguredTurnDurationMs(authoritativeMatch),
          matchId,
          startedAt: clock.now().toISOString(),
          turnId: authoritativeMatch.turnId
        });
        matchRuntime.turnTimerRemainingMs = timerState.remainingMs;
        publishTurnState({
          authoritativeMatch,
          matchId
        });
      }

      if (
        selectedPowerup.powerupId === 'speed_up' &&
        authoritativeMatch &&
        readTurnTimerService() &&
        typeof readTurnTimerService().setTurnTimer === 'function'
      ) {
        const currentTimerState = resolveAuthoritativeTimerState({
          authoritativeMatch,
          fallbackMs: matchRuntime.turnTimerRemainingMs,
          matchId
        });
        const nextRemainingMs = Math.min(currentTimerState.remainingMs, 10_000);
        const timerState = readTurnTimerService().setTurnTimer({
          durationMilliseconds: nextRemainingMs,
          matchId,
          startedAt: clock.now().toISOString(),
          turnId: authoritativeMatch.turnId
        });
        matchRuntime.turnTimerRemainingMs = timerState.remainingMs;
        publishTurnState({
          authoritativeMatch,
          matchId
        });
      }

      if (
        selectedPowerup.powerupId === 'skip' &&
        matchRuntimeService &&
        typeof matchRuntimeService.advanceTurnWithoutSubmission === 'function'
      ) {
        const snapshotAfter = matchRuntimeService.advanceTurnWithoutSubmission({
          matchId,
          participantId
        });
        authoritativeMatch = syncAuthoritativeTurnState(matchRuntime);
        if (authoritativeMatch) {
          matchRuntime.matchStateAllowsPowerups = authoritativeMatch.status === 'active';
        }
        publishTurnStateAndAdvance({
          authoritativeMatch,
          matchId,
          snapshotAfter
        });
      }

      selectedPowerup.remainingUses -= 1;

      const resolvedAt = clock.now().toISOString();
      const matchLogEntryId = `powerup-log-${randomUUID()}`;
      const activationOutcome = createPowerupActivationOutcome({
        activationOutcomeId: `outcome-${randomUUID()}`,
        activationRequestId: activationRequest.activationRequestId,
        appliedStateVersion: nextVersion,
        matchId,
        outcome: 'consumed',
        participantId,
        playerMessage: buildPlayerMessage({
          outcome: 'consumed',
          remainingUsesAfter: selectedPowerup.remainingUses
        }),
        resolvedAt
      });

      const activatingParticipantDisplayName =
        authoritativeMatch
          ? resolveParticipantDisplayName({
              authoritativeMatch,
              participantId
            })
          : participantId;
      const stateChange = createAuthoritativePowerupStateChange({
        affectedParticipantIds,
        createdAt: resolvedAt,
        effectSummary: buildEffectSummary({
          activatingParticipantDisplayName,
          selectedPowerup,
          target
        }),
        matchId,
        stateVersion: nextVersion,
        triggeringActivationOutcomeId: activationOutcome.activationOutcomeId
      });
      const listTeamsResult =
        selectedPowerup.powerupId === 'list_teams' && typeof listTeamsResolver === 'function'
          ? listTeamsResolver({
              matchId,
              participantId,
              powerupId: selectedPowerup.powerupId
            })
          : null;

      matchRuntime.state = {
        ...matchRuntime.state,
        lastPowerupActivation: {
          activatedByParticipantId: participantId,
          ...(listTeamsResult
            ? {
                listTeamsResult: structuredClone(listTeamsResult)
              }
            : {}),
          powerupId: selectedPowerup.powerupId,
          status: 'consumed',
          target: target ? structuredClone(target) : null,
          version: nextVersion
        }
      };

      const matchLogEntry = {
        loggedAt: resolvedAt,
        matchId,
        matchPowerupLogEntryId: matchLogEntryId,
        participantId,
        powerupId: selectedPowerup.powerupId,
        remainingUsesAfter: selectedPowerup.remainingUses,
        triggeringActivationRequestId: activationRequest.activationRequestId
      };
      matchRuntime.matchPowerupLogEntries.push(matchLogEntry);

      setInventoryMeta({
        lastOutcome: 'consumed',
        matchRuntime,
        participantId,
        powerupId: selectedPowerup.powerupId
      });

      matchPowerupResyncService.retainLatestSnapshot({
        matchId,
        retainedForParticipantIds: affectedParticipantIds,
        state: matchRuntime.state,
        stateVersion: nextVersion
      });

      powerupConflictPolicy.recordAccepted({
        conflictGroup: selectedPowerup.conflictGroup,
        matchId,
        stateVersion: nextVersion
      });

      matchPowerupGateway.publishStateApplied({
        affectedParticipantIds,
        dispatchedAt: resolvedAt,
        effectSummary: stateChange.effectSummary,
        matchId,
        state: matchRuntime.state,
        stateVersion: nextVersion,
        triggeringPowerupId: selectedPowerup.powerupId
      });

      matchPowerupGateway.publishPowerupConsumed({
        affectedParticipantIds,
        dispatchedAt: resolvedAt,
        matchId,
        matchLogEntryId,
        participantId,
        powerupId: selectedPowerup.powerupId,
        remainingUsesAfter: selectedPowerup.remainingUses,
        state: matchRuntime.state,
        stateVersion: nextVersion
      });

      if (powerupFeedbackService) {
        const partialEffect = readPartialEffectDetail({
          selectedPowerup,
          target
        });
        const participantConnectionStates = Object.fromEntries(
          [...matchRuntime.participantRealtimeState.entries()].map(([runtimeParticipantId, realtimeState]) => [
            runtimeParticipantId,
            realtimeState.connectionState
          ])
        );
        const directlyAffectedParticipantIds =
          target && typeof target.participantId === 'string'
            ? [target.participantId]
            : [];
        powerupFeedbackService.recordSuccessfulOutcome({
          activationRequestId: activationRequest.activationRequestId,
          affectedParticipantIds,
          authoritativeStateVersion: nextVersion,
          directlyAffectedParticipantIds,
          effectSummary: stateChange.effectSummary,
          initiatingParticipantDisplayName: activatingParticipantDisplayName,
          initiatingParticipantId: participantId,
          matchId,
          participantConnectionStates,
          participants: [...matchRuntime.participants],
          partialEffect,
          powerupDisplayName: selectedPowerup.displayName,
          powerupId: selectedPowerup.powerupId,
          projection: {
            availableActionsChanged: true,
            chainStateChanged: false,
            historyChanged: true,
            timerStateChanged: true,
            turnStateChanged: true
          },
          stateSnapshot: matchRuntime.state
        });
      }

      if (opponentPowerupUsageService) {
        const participantConnectionStates = Object.fromEntries(
          [...matchRuntime.participantRealtimeState.entries()].map(([runtimeParticipantId, realtimeState]) => [
            runtimeParticipantId,
            realtimeState.connectionState
          ])
        );

        opponentPowerupUsageService.recordSuccessfulOutcome({
          activationRequestId: activationRequest.activationRequestId,
          authoritativeStateVersion: nextVersion,
          effectSummary: stateChange.effectSummary,
          initiatingParticipantDisplayName: activatingParticipantDisplayName,
          initiatingParticipantId: participantId,
          matchId,
          participantConnectionStates,
          participants: [...matchRuntime.participants],
          powerupDisplayName: selectedPowerup.displayName,
          powerupId: selectedPowerup.powerupId,
          projection: {
            availableActionsChanged: true,
            chainStateChanged: false,
            timerStateChanged: true,
            turnStateChanged: true
          },
          stateSnapshot: matchRuntime.state
        });
      }

      const result = {
        activationOutcome,
        body: {
          activationRequestId: activationRequest.activationRequestId,
          matchId,
          matchLogEntryId,
          message: activationOutcome.playerMessage,
              outcome: 'consumed',
              participantId,
              powerupId: selectedPowerup.powerupId,
              ...(listTeamsResult
                ? {
                    listTeamsResult: structuredClone(listTeamsResult)
                  }
                : {}),
              remainingUsesAfter: selectedPowerup.remainingUses,
              stateVersion: nextVersion
            },
        httpStatus: 200,
        stateChange
      };

      matchRuntime.finalizedByRequestId.set(activationRequest.activationRequestId, cloneStoredResult(result));
      return result;
    },
    getDebugSnapshot({ matchId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return null;
      }

      const powerupsByParticipant = {};
      for (const [participantId, powerupMap] of matchRuntime.powerupsByParticipant.entries()) {
        powerupsByParticipant[participantId] = [...powerupMap.values()].map((powerup) =>
          structuredClone(powerup)
        );
      }

      const powerupInventoryMetaByParticipant = {};
      for (const [participantId, metaMap] of matchRuntime.powerupInventoryMetaByParticipant.entries()) {
        powerupInventoryMetaByParticipant[participantId] = Object.fromEntries(
          [...metaMap.entries()].map(([powerupId, meta]) => [powerupId, structuredClone(meta)])
        );
      }

      return {
        currentTurnOwnerParticipantId: matchRuntime.currentTurnOwnerParticipantId,
        matchId: matchRuntime.matchId,
        matchPowerupLogEntries: structuredClone(matchRuntime.matchPowerupLogEntries),
        matchStateAllowsPowerups: matchRuntime.matchStateAllowsPowerups,
        operatorAlerts: structuredClone(matchRuntime.operatorAlerts),
        participantRealtimeState: [...matchRuntime.participantRealtimeState.values()].map((entry) =>
          structuredClone(entry)
        ),
        participants: [...matchRuntime.participants],
        powerupInventoryMetaByParticipant,
        powerupsByParticipant,
        recoveryIncidents: structuredClone(matchRuntime.recoveryIncidents),
        state: structuredClone(matchRuntime.state),
        stateVersion: matchRuntime.stateVersion,
        turnTimerRemainingMs: matchRuntime.turnTimerRemainingMs
      };
    },
    getMatchPowerupLogEntries({ matchId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return [];
      }

      return structuredClone(matchRuntime.matchPowerupLogEntries);
    },
    getOperatorAlerts({ matchId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return [];
      }

      return structuredClone(matchRuntime.operatorAlerts);
    },
    getParticipantPowerupInventory({ matchId, participantId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return {
          body: {
            errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can view powerup inventory for this match.'
          },
          httpStatus: 403
        };
      }

      return {
        body: createInventorySnapshot({
          matchRuntime,
          participantId
        }),
        httpStatus: 200
      };
    },
    getParticipantPowerups({ matchId, participantId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return {
          body: {
            errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can list in-match powerups for this match.'
          },
          httpStatus: 403
        };
      }
      syncAuthoritativeTurnState(matchRuntime);

      const participantPowerups = matchRuntime.powerupsByParticipant.get(participantId) ?? new Map();
      const powerups = [...participantPowerups.values()].map((powerup) => {
        const { availability } = matchPowerupAvailabilityService.evaluateAvailability({
          matchSnapshot: matchRuntime,
          participantId,
          powerup
        });
        const meta = getInventoryMeta(matchRuntime, participantId, powerup.powerupId);

        return {
          availabilityState: availability.availabilityState,
          displayName: powerup.displayName,
          lastOutcome: meta?.lastOutcome ?? 'none',
          lastUpdatedAt: meta?.lastUpdatedAt ?? clock.now().toISOString(),
          powerupId: powerup.powerupId,
          remainingUses: powerup.remainingUses,
          requiresGraphValidation: powerup.requiresGraphValidation,
          requiresTarget: powerup.requiresTarget,
          timingWindowType: availability.timingWindowType
        };
      });
      const listTeamsResult =
        typeof listTeamsResolver === 'function'
          ? listTeamsResolver({
              matchId,
              participantId,
              powerupId: 'list_teams'
            })
          : null;
      const blockTargetCatalog =
        typeof blockTargetCatalogResolver === 'function'
          ? blockTargetCatalogResolver()
          : null;

      return {
        body: {
          ...(blockTargetCatalog
            ? {
                blockTargetCatalog
              }
            : {}),
          currentTurnOwnerParticipantId: matchRuntime.currentTurnOwnerParticipantId,
          ...(typeof listTeamsResolver === 'function'
            ? {
                listTeamsResult: listTeamsResult ?? null
              }
            : {}),
          matchId,
          matchStateAllowsPowerups: matchRuntime.matchStateAllowsPowerups,
          participantId,
          powerups,
          turnTimerRemainingMs: matchRuntime.turnTimerRemainingMs
        },
        httpStatus: 200
      };
    },
    getRecoveryIncidents({ matchId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return [];
      }

      return structuredClone(matchRuntime.recoveryIncidents);
    },
    hasMatchParticipant({ matchId, participantId }) {
      const matchRuntime = findMatchRuntime(matchId);
      return Boolean(matchRuntime?.participants.has(participantId));
    },
    markParticipantConnected({ matchId, participantId, resyncRequired = false }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return false;
      }

      setConnectionState({
        connectionState: 'reconnected',
        matchRuntime,
        participantId,
        resyncRequired
      });
      return true;
    },
    markParticipantDisconnected({ matchId, participantId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return false;
      }

      setConnectionState({
        connectionState: 'temporarily_disconnected',
        matchRuntime,
        participantId,
        resyncRequired: true
      });
      return true;
    },
    resyncParticipant({ matchId, participantId }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime || !matchRuntime.participants.has(participantId)) {
        return {
          body: {
            errorCode: 'MATCH_POWERUP_PARTICIPANT_FORBIDDEN',
            message: 'Only active match participants can request powerup resynchronization.'
          },
          httpStatus: 403
        };
      }

      const retained = matchPowerupResyncService.getLatestSnapshot({ matchId });
      const latestStateVersion = retained?.snapshot.stateVersion ?? matchRuntime.stateVersion;
      const latestState = retained?.snapshot.state ?? matchRuntime.state;

      matchRuntime.participantRealtimeState.set(
        participantId,
        createParticipantRealtimeState({
          connectionState: 'reconnected',
          lastConnectionChangeAt: clock.now().toISOString(),
          lastDeliveredStateVersion: latestStateVersion,
          matchId,
          participantId,
          resyncRequired: false
        })
      );

      return {
        body: {
          includesMissedEventReplay: false,
          matchId,
          participantId,
          resyncSource: 'latest_authoritative_snapshot',
          state: structuredClone(latestState),
          stateVersion: latestStateVersion
        },
        httpStatus: 200
      };
    },
    seedMatch({
      currentTurnOwnerParticipantId,
      matchId,
      matchStateAllowsPowerups = true,
      participants,
      powerupsByParticipant,
      state = {},
      stateVersion = 0,
      turnTimerRemainingMs = 30000
    }) {
      const participantSet = new Set(participants ?? []);
      const nowIso = clock.now().toISOString();

      const seededPowerupsByParticipant = new Map();
      for (const participantId of participantSet) {
        const configuredPowerups = powerupsByParticipant?.[participantId] ?? [];
        seededPowerupsByParticipant.set(
          participantId,
          new Map(configuredPowerups.map((powerup) => [powerup.powerupId, clonePowerupDefinition(powerup)]))
        );
      }

      const participantRealtimeState = new Map();
      for (const participantId of participantSet) {
        participantRealtimeState.set(
          participantId,
          createParticipantRealtimeState({
            connectionState: 'connected',
            lastConnectionChangeAt: nowIso,
            lastDeliveredStateVersion: stateVersion,
            matchId,
            participantId,
            resyncRequired: false
          })
        );
      }

      const powerupInventoryMetaByParticipant = new Map();
      for (const participantId of participantSet) {
        const powerupMap = seededPowerupsByParticipant.get(participantId);
        const metaMap = new Map();
        for (const powerupId of powerupMap.keys()) {
          metaMap.set(powerupId, {
            lastOutcome: 'none',
            lastUpdatedAt: nowIso
          });
        }
        powerupInventoryMetaByParticipant.set(participantId, metaMap);
      }

      matchRuntimeById.set(matchId, {
        currentTurnOwnerParticipantId,
        debugOverrideCurrentTurnOwnerParticipantId: null,
        debugOverrideMatchStateAllowsPowerups: null,
        debugOverrideTurnTimerRemainingMs: null,
        finalizedByRequestId: new Map(),
        forcedApplyValidationFailurePowerupIds: new Set(),
        forcedPostApplyFailurePowerupIds: new Set(),
        matchId,
        matchPowerupLogEntries: [],
        matchStateAllowsPowerups,
        operatorAlerts: [],
        participantRealtimeState,
        participants: participantSet,
        powerupInventoryMetaByParticipant,
        powerupsByParticipant: seededPowerupsByParticipant,
        recoveryIncidents: [],
        state: structuredClone(state),
        stateVersion,
        turnTimerRemainingMs
      });

      powerupStateVersionService.initializeMatch({
        matchId,
        stateVersion
      });

      if (powerupFeedbackService) {
        powerupFeedbackService.seedMatch({
          matchId,
          participants: [...participantSet],
          state,
          stateVersion
        });
      }

      if (opponentPowerupUsageService) {
        opponentPowerupUsageService.seedMatch({
          matchId,
          participants: [...participantSet],
          state,
          stateVersion
        });
      }
    },
    setApplyValidationFailure({
      matchId,
      powerupId,
      value
    }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return false;
      }

      if (value) {
        matchRuntime.forcedApplyValidationFailurePowerupIds.add(powerupId);
      } else {
        matchRuntime.forcedApplyValidationFailurePowerupIds.delete(powerupId);
      }
      return true;
    },
    setMatchStateAllowsPowerups({
      matchId,
      value
    }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return false;
      }

      matchRuntime.matchStateAllowsPowerups = value === true;
      matchRuntime.debugOverrideMatchStateAllowsPowerups = value === true;
      return true;
    },
    setPostApplyFailure({
      matchId,
      powerupId,
      value
    }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return false;
      }

      if (value) {
        matchRuntime.forcedPostApplyFailurePowerupIds.add(powerupId);
      } else {
        matchRuntime.forcedPostApplyFailurePowerupIds.delete(powerupId);
      }
      return true;
    },
    setTurnState({
      currentTurnOwnerParticipantId,
      matchId,
      turnTimerRemainingMs
    }) {
      const matchRuntime = findMatchRuntime(matchId);
      if (!matchRuntime) {
        return false;
      }

      matchRuntime.currentTurnOwnerParticipantId = currentTurnOwnerParticipantId;
      matchRuntime.turnTimerRemainingMs = turnTimerRemainingMs;
      matchRuntime.debugOverrideCurrentTurnOwnerParticipantId = currentTurnOwnerParticipantId;
      matchRuntime.debugOverrideTurnTimerRemainingMs = turnTimerRemainingMs;
      return true;
    }
  };
}
