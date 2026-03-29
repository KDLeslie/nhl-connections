/* Purpose: Orchestrate UC-13 list, activate, conflict, and reconnect flows using authoritative runtime state. */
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
  if (outcome === 'rejected_target') {
    return 422;
  }

  return 409;
}

/**
 * Create the UC-13 activation orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchPowerupAvailabilityService: ReturnType<import('./matchPowerupAvailabilityService.js').createMatchPowerupAvailabilityService>,
 *   matchPowerupGateway: ReturnType<import('../../realtime/matchPowerupGateway.js').createMatchPowerupGateway>,
 *   matchPowerupResyncService: ReturnType<import('./matchPowerupResyncService.js').createMatchPowerupResyncService>,
 *   matchPowerupValidationService: ReturnType<import('./matchPowerupValidationService.js').createMatchPowerupValidationService>,
 *   powerupConflictPolicy: ReturnType<import('./powerupConflictPolicy.js').createPowerupConflictPolicy>,
 *   powerupStateVersionService: ReturnType<import('./powerupStateVersionService.js').createPowerupStateVersionService>
 * }} options
 */
export function createMatchPowerupActivationService({
  clock,
  matchPowerupAvailabilityService,
  matchPowerupGateway,
  matchPowerupResyncService,
  matchPowerupValidationService,
  powerupConflictPolicy,
  powerupStateVersionService
}) {
  const matchRuntimeById = new Map();

  function findMatchRuntime(matchId) {
    return matchRuntimeById.get(matchId) ?? null;
  }

  function findParticipantPowerup(matchRuntime, participantId, powerupId) {
    return matchRuntime.powerupsByParticipant.get(participantId)?.get(powerupId) ?? null;
  }

  function buildPlayerMessage(outcome) {
    switch (outcome) {
      case 'accepted':
        return 'Powerup activated successfully.';
      case 'rejected_no_uses':
        return 'That powerup has no uses remaining.';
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

  function createRejection({
    activationRequest,
    outcome,
    powerup,
    targetRequired,
    timingWindowType
  }) {
    const resolvedAt = clock.now().toISOString();
    const activationOutcome = createPowerupActivationOutcome({
      activationOutcomeId: `outcome-${randomUUID()}`,
      activationRequestId: activationRequest.activationRequestId,
      appliedStateVersion: null,
      matchId: activationRequest.matchId,
      outcome,
      participantId: activationRequest.participantId,
      playerMessage: buildPlayerMessage(outcome),
      resolvedAt
    });

    const body = {
      activationRequestId: activationRequest.activationRequestId,
      message: activationOutcome.playerMessage,
      outcome,
      ...(powerup ? { powerupId: powerup.powerupId } : {}),
      ...(outcome === 'rejected_timing' ? { timingWindowType } : {}),
      ...(outcome === 'rejected_target' ? { targetRequired } : {}),
      ...(outcome === 'rejected_conflict' ? { reason: 'first_valid_server_received' } : {})
    };

    matchPowerupGateway.publishActivationRejected({
      activationRequestId: activationRequest.activationRequestId,
      matchId: activationRequest.matchId,
      message: activationOutcome.playerMessage,
      outcome,
      recipientParticipantIds: [activationRequest.participantId]
    });

    return {
      activationOutcome,
      body,
      httpStatus: resolveRejectedStatus(outcome)
    };
  }

  return {
    activatePowerup({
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

      const selectedPowerup = findParticipantPowerup(matchRuntime, participantId, powerupId);
      const activationRequest = createMatchPowerupActivationRequest({
        activationRequestId: `activation-${randomUUID()}`,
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
          outcome: 'rejected_no_uses',
          powerup: selectedPowerup,
          targetRequired: selectedPowerup.requiresTarget,
          timingWindowType: timingWindow.windowType
        });
      }

      if (availability.availabilityState === 'timing_blocked') {
        return createRejection({
          activationRequest,
          outcome: 'rejected_timing',
          powerup: selectedPowerup,
          targetRequired: selectedPowerup.requiresTarget,
          timingWindowType: timingWindow.windowType
        });
      }

      if (availability.availabilityState === 'match_state_blocked') {
        return createRejection({
          activationRequest,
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
          outcome: 'rejected_target',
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
          message: buildPlayerMessage('rejected_conflict'),
          outcome: 'rejected_conflict',
          recipientParticipantIds: [participantId]
        });
        return {
          activationOutcome: createPowerupActivationOutcome({
            activationOutcomeId: `outcome-${randomUUID()}`,
            activationRequestId: activationRequest.activationRequestId,
            appliedStateVersion: null,
            matchId,
            outcome: 'rejected_conflict',
            participantId,
            playerMessage: buildPlayerMessage('rejected_conflict'),
            resolvedAt: clock.now().toISOString()
          }),
          body: toConflictBody({
            activationRequestId: activationRequest.activationRequestId
          }),
          httpStatus: 409
        };
      }

      selectedPowerup.remainingUses -= 1;

      const nextVersion = powerupStateVersionService.advance({
        matchId
      });
      matchRuntime.stateVersion = nextVersion;
      matchRuntime.state = {
        ...matchRuntime.state,
        lastPowerupActivation: {
          activatedByParticipantId: participantId,
          powerupId: selectedPowerup.powerupId,
          target: target ? structuredClone(target) : null,
          version: nextVersion
        }
      };

      const activationOutcome = createPowerupActivationOutcome({
        activationOutcomeId: `outcome-${randomUUID()}`,
        activationRequestId: activationRequest.activationRequestId,
        appliedStateVersion: nextVersion,
        matchId,
        outcome: 'accepted',
        participantId,
        playerMessage: buildPlayerMessage('accepted'),
        resolvedAt: clock.now().toISOString()
      });

      const affectedParticipantIds = resolveAffectedParticipantIds({
        matchRuntime,
        participantId,
        target
      });
      const stateChange = createAuthoritativePowerupStateChange({
        affectedParticipantIds,
        createdAt: clock.now().toISOString(),
        effectSummary: selectedPowerup.effectSummary ?? `${selectedPowerup.displayName} activated.`,
        matchId,
        stateVersion: nextVersion,
        triggeringActivationOutcomeId: activationOutcome.activationOutcomeId
      });

      updateRealtimeDeliveryAfterAccept({
        affectedParticipantIds,
        matchRuntime,
        nextVersion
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
        dispatchedAt: clock.now().toISOString(),
        effectSummary: stateChange.effectSummary,
        matchId,
        state: matchRuntime.state,
        stateVersion: nextVersion,
        triggeringPowerupId: selectedPowerup.powerupId
      });

      return {
        activationOutcome,
        body: {
          activationRequestId: activationRequest.activationRequestId,
          message: activationOutcome.playerMessage,
          outcome: 'accepted'
        },
        httpStatus: 202,
        stateChange
      };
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

      return {
        currentTurnOwnerParticipantId: matchRuntime.currentTurnOwnerParticipantId,
        matchId: matchRuntime.matchId,
        matchStateAllowsPowerups: matchRuntime.matchStateAllowsPowerups,
        participantRealtimeState: [...matchRuntime.participantRealtimeState.values()].map((entry) =>
          structuredClone(entry)
        ),
        participants: [...matchRuntime.participants],
        powerupsByParticipant,
        state: structuredClone(matchRuntime.state),
        stateVersion: matchRuntime.stateVersion,
        turnTimerRemainingMs: matchRuntime.turnTimerRemainingMs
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

      const participantPowerups = matchRuntime.powerupsByParticipant.get(participantId) ?? new Map();
      const powerups = [...participantPowerups.values()].map((powerup) => {
        const { availability } = matchPowerupAvailabilityService.evaluateAvailability({
          matchSnapshot: matchRuntime,
          participantId,
          powerup
        });

        return {
          availabilityState: availability.availabilityState,
          displayName: powerup.displayName,
          powerupId: powerup.powerupId,
          remainingUses: powerup.remainingUses,
          requiresGraphValidation: powerup.requiresGraphValidation,
          requiresTarget: powerup.requiresTarget,
          timingWindowType: availability.timingWindowType
        };
      });

      return {
        body: {
          currentTurnOwnerParticipantId: matchRuntime.currentTurnOwnerParticipantId,
          matchId,
          matchStateAllowsPowerups: matchRuntime.matchStateAllowsPowerups,
          participantId,
          powerups,
          turnTimerRemainingMs: matchRuntime.turnTimerRemainingMs
        },
        httpStatus: 200
      };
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

      matchRuntimeById.set(matchId, {
        currentTurnOwnerParticipantId,
        matchId,
        matchStateAllowsPowerups,
        participantRealtimeState,
        participants: participantSet,
        powerupsByParticipant: seededPowerupsByParticipant,
        state: structuredClone(state),
        stateVersion,
        turnTimerRemainingMs
      });

      powerupStateVersionService.initializeMatch({
        matchId,
        stateVersion
      });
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
      return true;
    }
  };
}
