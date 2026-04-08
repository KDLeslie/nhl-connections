/* Purpose: Coordinate the UC-40 authoritative realtime runtime, APIs, and observability in one service. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import {
  createParticipantConnectionState,
  PARTICIPANT_CONNECTION_STATE
} from '../../models/realtime/participantConnectionState.js';
import { ROLES } from '../../security/roles.js';
import { createActionFingerprint } from '../../validation/authoritative-state/actionFingerprint.js';
import { createValidateAction } from '../../validation/authoritative-state/validateAction.js';
import { createApplyAcceptedAction } from '../authoritative-state/applyAcceptedAction.js';
import { createAuthoritativeStateRepository } from '../authoritative-state/authoritativeStateRepository.js';
import { createBuildResyncSnapshot } from '../authoritative-state/buildResyncSnapshot.js';
import { createClassifyRejection } from '../authoritative-state/classifyRejection.js';
import { createDisconnectTimeoutPolicy } from '../authoritative-state/disconnectTimeoutPolicy.js';
import { createNextActionGuidanceResolver } from '../authoritative-state/nextActionGuidanceResolver.js';
import { createProcessSubmissionQueue } from '../authoritative-state/processSubmissionQueue.js';
import { createReplayDetectionService } from '../authoritative-state/replayDetectionService.js';
import { createSuspiciousAuditService } from '../authoritative-state/suspiciousAuditService.js';
import { createValidationOutcomeSchema } from '../authoritative-state/validationOutcomeSchema.js';
import { createConflictResolutionService } from './conflictResolutionService.js';
import { createDisconnectionTimerPolicyService } from './disconnectionTimerPolicyService.js';
import { createMatchStateBroadcastService } from './matchStateBroadcastService.js';
import { createMatchStateOrderingService } from './matchStateOrderingService.js';
import { createOperationalSignalEmitter } from './operationalSignalEmitter.js';
import { createOutageActionRejectionService } from './outageActionRejectionService.js';
import { createRapidUpdateBatchDispatcher } from './rapidUpdateBatchDispatcher.js';
import { createRejoinResyncService } from './rejoinResyncService.js';
import { createReliabilitySummaryService } from './reliabilitySummaryService.js';
import { createActionValidityEvaluator } from './actionValidityEvaluator.js';
import { resolveRegisteredPlayerDisplayName } from '../registeredPlayerDisplayName.js';

function cloneValue(value) {
  return structuredClone(value);
}

function buildMatchNotFoundError(matchId) {
  return new ApiError({
    errorCode: 'match_not_found',
    message: `No realtime match session exists for ${matchId}.`,
    status: 404
  });
}

function buildForbiddenError() {
  return new ApiError({
    errorCode: 'match_submission_forbidden',
    message: 'The supplied session does not match an active participant in this match.',
    status: 403
  });
}

function buildAdminRealtimeForbiddenError() {
  return new ApiError({
    errorCode: 'match_submission_forbidden',
    message: 'Admin review access does not permit live match participation.',
    status: 403
  });
}

/**
 * Create the UC-40 realtime runtime service.
 * @param {{
 *   actionValidityEvaluator?: ReturnType<import('./actionValidityEvaluator.js').createActionValidityEvaluator>,
 *   broadcastService?: ReturnType<import('./matchStateBroadcastService.js').createMatchStateBroadcastService>,
 *   clock?: { now: () => Date },
 *   conflictResolutionService?: ReturnType<import('./conflictResolutionService.js').createConflictResolutionService>,
 *   disconnectionTimerPolicyService?: ReturnType<import('./disconnectionTimerPolicyService.js').createDisconnectionTimerPolicyService>,
 *   operationalSignalRepository?: ReturnType<import('./operationalSignalRepository.js').createOperationalSignalRepository>,
 *   operationalSignalEmitter?: ReturnType<import('./operationalSignalEmitter.js').createOperationalSignalEmitter>,
 *   orderingService?: ReturnType<import('./matchStateOrderingService.js').createMatchStateOrderingService>,
 *   outageActionRejectionService?: ReturnType<import('./outageActionRejectionService.js').createOutageActionRejectionService>,
 *   rapidUpdateBatchDispatcher?: ReturnType<import('./rapidUpdateBatchDispatcher.js').createRapidUpdateBatchDispatcher>,
 *   rejoinResyncService?: ReturnType<import('./rejoinResyncService.js').createRejoinResyncService>,
 *   reliabilitySummaryService?: ReturnType<import('./reliabilitySummaryService.js').createReliabilitySummaryService>
 * }} options
 */
export function createRealtimeMatchService({
  actionValidityEvaluator = createActionValidityEvaluator(),
  applyAcceptedAction = null,
  authoritativeStateRepository = null,
  broadcastService = createMatchStateBroadcastService(),
  buildResyncSnapshot = createBuildResyncSnapshot(),
  classifyRejection = createClassifyRejection(),
  clock = {
    now: () => new Date()
  },
  conflictResolutionService = createConflictResolutionService(),
  disconnectTimeoutPolicy = null,
  disconnectionTimerPolicyService = createDisconnectionTimerPolicyService({
    clock
  }),
  nextActionGuidanceResolver = createNextActionGuidanceResolver(),
  operationalSignalRepository = {
    listByMatch() {
      return [];
    }
  },
  operationalSignalEmitter = createOperationalSignalEmitter({
    clock,
    operationalSignalRepository
  }),
  orderingService = createMatchStateOrderingService({
    clock
  }),
  outageActionRejectionService = createOutageActionRejectionService(),
  processSubmissionQueue = createProcessSubmissionQueue(),
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  rapidUpdateBatchDispatcher = createRapidUpdateBatchDispatcher(),
  replayDetectionService = null,
  rejoinResyncService = createRejoinResyncService(),
  reliabilitySummaryService = createReliabilitySummaryService(),
  suspiciousAuditService = null,
  validateAuthoritativeAction = null,
  validationOutcomeSchema = createValidationOutcomeSchema()
} = {}) {
  const matches = new Map();
  const authoritativeRepository =
    authoritativeStateRepository ?? createAuthoritativeStateRepository({
      realtimeMatchService: {
        getMatch(matchId) {
          return matches.get(matchId);
        }
      }
    });
  const acceptedActionApplier =
    applyAcceptedAction ?? createApplyAcceptedAction({
      orderingService
    });
  const replayService =
    replayDetectionService ?? createReplayDetectionService({
      clock
    });
  const auditService =
    suspiciousAuditService ?? createSuspiciousAuditService({
      clock
    });
  const authoritativeValidator =
    validateAuthoritativeAction ?? createValidateAction({
      canonicalRelationshipValidator: {
        validate({ action }) {
          return action?.canonicalRelationshipValid !== false;
        }
      }
    });
  const disconnectPolicy =
    disconnectTimeoutPolicy ?? createDisconnectTimeoutPolicy({
      clock
    });

  let ingressSequence = 0;

  function getMatch(matchId) {
    const match = matches.get(matchId);
    if (!match) {
      throw buildMatchNotFoundError(matchId);
    }
    return match;
  }

  function getParticipant(match, participantId) {
    const participant = match.participants.find(
      (candidate) => candidate.participantId === participantId
    );
    if (!participant) {
      throw buildForbiddenError();
    }
    return participant;
  }

  function authorizeActor({ actor, match, participantId, allowReview = false }) {
    if (actor.role === ROLES.ADMIN) {
      if (!allowReview) {
        throw buildAdminRealtimeForbiddenError();
      }
      return null;
    }

    const participant = getParticipant(match, participantId);
    if (actor.role === ROLES.REGISTERED_USER && participant.accountId === actor.accountId) {
      return participant;
    }
    if (actor.role === ROLES.GUEST_USER && participant.guestSessionId === actor.guestSessionId) {
      return participant;
    }

    throw buildForbiddenError();
  }

  function publishPendingBatch(match) {
    const flushed = rapidUpdateBatchDispatcher.flush(match.matchId);
    if (!flushed) {
      return null;
    }

    match.state = cloneValue(flushed.orderedState.state);
    const event = broadcastService.publishStateUpdate({
      appliedFromActionId: flushed.orderedState.appliedFromActionId,
      batchWindowMs: flushed.batchWindowMs,
      batched: flushed.batched,
      matchId: match.matchId,
      publishedAt: flushed.orderedState.publishedAt,
      state: match.state,
      stateVersion: match.state.stateVersion
    });

    return event;
  }

  return {
    applyTimerLoss({ matchId, participantId }) {
      const match = getMatch(matchId);
      const current = match.connectionStates.get(participantId);
      const next = disconnectionTimerPolicyService.applyTimerLoss(current);
      match.connectionStates.set(participantId, next);
      broadcastService.publishConnectionState({
        connectionState: next.connectionState,
        matchId,
        participantId,
        timerLossApplied: true
      });
      return cloneValue(next);
    },
    authorizeActionActor({ actor, matchId, participantId }) {
      return authorizeActor({
        actor,
        match: getMatch(matchId),
        participantId
      });
    },
    authorizeReviewActor({ actor, matchId, participantId }) {
      return authorizeActor({
        actor,
        allowReview: true,
        match: getMatch(matchId),
        participantId
      });
    },
    createMatch({
      matchId,
      participants,
      phase = 'active_play',
      scores = {},
      timerRemainingMs = 30000,
      turnOwnerParticipantId
    }) {
      const createdAt = clock.now().toISOString();
      const initialParticipants = participants.map((participant) => ({
        accountId: participant.accountId ?? null,
        displayName:
          participant.displayName ??
          participant.playerLabel ??
          (participant.accountId
            ? resolveRegisteredPlayerDisplayName({
                accountId: participant.accountId,
                fallback: participant.participantId,
                playerAccountModel
              })
            : participant.participantId),
        guestSessionId: participant.guestSessionId ?? null,
        participantId: participant.participantId,
        role: participant.role
      }));
      const connectionStates = new Map(
        initialParticipants.map((participant) => [
          participant.participantId,
          createParticipantConnectionState({
            connectionState: PARTICIPANT_CONNECTION_STATE.CONNECTED,
            lastSeenAt: createdAt,
            matchId,
            participantId: participant.participantId
          })
        ])
      );
      const match = {
        actionsByExpectedVersion: new Map(),
        connectionStates,
        createdAt,
        matchId,
        metrics: {
          authoritativeConsistencyViolations: 0,
          degradedIntervalsMinutes: [],
          degradedNetworkRecoveries: [],
          latencySamplesMs: [],
          outageRecoveryDurationsMs: [],
          rejectionCountsByClass: {},
          resyncRecoveryDurationsMs: []
        },
        participants: initialParticipants,
        serverAvailability: 'available',
        submissionHistory: [],
        state: {
          matchId,
          phase,
          scores: cloneValue(scores),
          stateVersion: 0,
          timerRemainingMs,
          turnOwnerParticipantId,
          updatedAt: createdAt
        }
      };
      matches.set(matchId, match);
      return cloneValue(match);
    },
    flushPendingUpdates(matchId) {
      return publishPendingBatch(getMatch(matchId));
    },
    getConnectionState(matchId, participantId) {
      return cloneValue(getMatch(matchId).connectionStates.get(participantId));
    },
    getMatch(matchId) {
      const match = getMatch(matchId);
      return {
        ...cloneValue(match),
        connectionStates: Object.fromEntries(
          [...match.connectionStates.entries()].map(([participantId, state]) => [
            participantId,
            cloneValue(state)
          ])
        )
      };
    },
    updateMatchState(matchId, updates) {
      const match = getMatch(matchId);
      match.state = {
        ...match.state,
        ...cloneValue(updates)
      };
      return cloneValue(match.state);
    },
    getOperationalSignals(matchId, filters) {
      getMatch(matchId);
      return operationalSignalRepository.listByMatch(matchId, filters);
    },
    getReliabilitySummary(matchId) {
      return reliabilitySummaryService.summarize({
        match: getMatch(matchId)
      });
    },
    getSuspiciousAuditFeed(matchId, filters = {}) {
      getMatch(matchId);
      return auditService.list(matchId, filters);
    },
    getSuspiciousAuditSummary(matchId) {
      getMatch(matchId);
      return auditService.summarize(matchId);
    },
    joinOrResync({ actor, matchId, participantId, mode = 'join', resyncDelayMs = 0 }) {
      const match = getMatch(matchId);
      authorizeActor({
        actor,
        match,
        participantId
      });
      const previous = match.connectionStates.get(participantId);
      if (!disconnectionTimerPolicyService.canRejoin(previous)) {
        throw new ApiError({
          errorCode: 'timer_loss_finalized',
          message: 'Timer-based loss is final and this participant can no longer rejoin.',
          status: 409
        });
      }

      const next = disconnectionTimerPolicyService.applyConnectionState(
        previous,
        mode === 'resync'
          ? PARTICIPANT_CONNECTION_STATE.REJOINING
          : PARTICIPANT_CONNECTION_STATE.CONNECTED
      );
      match.connectionStates.set(participantId, next);
      operationalSignalEmitter.emitResyncDelay({
        delayMs: resyncDelayMs,
        matchId,
        participantId
      });
      match.metrics.resyncRecoveryDurationsMs.push(resyncDelayMs);
      broadcastService.publishConnectionState({
        connectionState: next.connectionState,
        matchId,
        participantId,
        timerLossApplied: next.timerLossApplied
      });

      const response = rejoinResyncService.createResponse({
        match,
        participantConnectionState: next
      });

      match.connectionStates.set(
        participantId,
        disconnectionTimerPolicyService.applyConnectionState(
          next,
          PARTICIPANT_CONNECTION_STATE.CONNECTED
        )
      );

      if (mode === 'resync') {
        return {
          ...response,
          ...buildResyncSnapshot.build(match)
        };
      }

      return response;
    },
    listPublishedEvents(matchId) {
      return broadcastService.listPublishedEvents(matchId);
    },
    markParticipantDisconnected({ matchId, participantId, unsynchronized = false }) {
      const match = getMatch(matchId);
      const previous = match.connectionStates.get(participantId);
      const next = disconnectionTimerPolicyService.applyConnectionState(
        previous,
        unsynchronized
          ? PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED
          : PARTICIPANT_CONNECTION_STATE.DISCONNECTED
      );
      match.connectionStates.set(participantId, next);
      broadcastService.publishConnectionState({
        connectionState: next.connectionState,
        matchId,
        participantId,
        timerLossApplied: next.timerLossApplied
      });
      return cloneValue(next);
    },
    recordDegradedRecovery({ durationMs, intervalMinutes = 5, matchId }) {
      const match = getMatch(matchId);
      match.metrics.degradedIntervalsMinutes.push(intervalMinutes);
      match.metrics.degradedNetworkRecoveries.push(durationMs);
    },
    recordLatencySample({ durationMs, matchId }) {
      const match = getMatch(matchId);
      match.metrics.latencySamplesMs.push(durationMs);
    },
    recordOutageRecovery({ durationMs, matchId }) {
      const match = getMatch(matchId);
      match.metrics.outageRecoveryDurationsMs.push(durationMs);
    },
    setServerAvailability({ matchId, status }) {
      const match = getMatch(matchId);
      match.serverAvailability = status;
      return status;
    },
    submitAction({ action, actor, matchId, participantId }) {
      const match = getMatch(matchId);
      authorizeActor({
        actor,
        match,
        participantId
      });

      if (match.serverAvailability !== 'available') {
        operationalSignalEmitter.emitOutageActionRejection({
          matchId,
          participantId,
          reason: 'service temporarily unavailable',
          retryCondition: 'retry after service recovery is confirmed'
        });
        const error = outageActionRejectionService.createApiError();
        error.details = {
          ...error.details,
          ...validationOutcomeSchema.unavailable({
            actionId: action?.actionId ?? null
          })
        };
        throw error;
      }

      const actionId = action.actionId ?? randomUUID();
      const expectedVersion = action.expectedVersion ?? match.state.stateVersion;
      const serverReceivedAt = clock.now().toISOString();
      ingressSequence += 1;
      const sessionId = actor.sessionId ?? actor.guestSessionId ?? actor.role;
      const fingerprint = createActionFingerprint({
        actionType: action.actionType ?? 'state_change',
        matchId,
        participantId,
        payload: action.payload ?? action,
        sessionId
      });
      const queuedSubmissions = processSubmissionQueue.next([
        {
          action,
          actionId,
          expectedVersion,
          fingerprint,
          ingressSequence,
          participantId,
          serverReceivedAt
        }
      ]);
      const evaluation = actionValidityEvaluator.evaluate({
        action,
        actionId,
        match: {
          now: serverReceivedAt,
          state: match.state
        },
        participantId,
        sessionValid: true
      });

      if (replayService.wasReplay(fingerprint)) {
        const reasonCode = 'replay_window_duplicate';
        match.metrics.rejectionCountsByClass.rejected_replay =
          (match.metrics.rejectionCountsByClass.rejected_replay ?? 0) + 1;
        return {
          ...validationOutcomeSchema.rejected({
            actionId,
            nextActionGuidance: nextActionGuidanceResolver.resolve(reasonCode),
            reasonCode,
            validationStatus: 'rejected_replay'
          }),
          evaluation,
          ordering: queuedSubmissions[0]
        };
      }

      const authoritativeValidation = authoritativeValidator.validate({
        action,
        match: authoritativeRepository.getMatch(matchId),
        participantId
      });

      if (!evaluation.valid || !authoritativeValidation.valid) {
        const rejection = classifyRejection.fromValidation(
          authoritativeValidation.valid
            ? {
              reasonCode: evaluation.reasons[0] ?? 'action_payload_invalid',
              validationStatus:
                evaluation.reasons[0] === 'turn_not_owned_by_participant'
                  ? 'rejected_out_of_turn'
                  : 'rejected_invalid'
            }
            : authoritativeValidation
        );
        const outcome = validationOutcomeSchema.rejected({
          actionId,
          nextActionGuidance: nextActionGuidanceResolver.resolve(rejection.reasonCode),
          reasonCode: rejection.reasonCode,
          validationStatus: rejection.validationStatus
        });
        match.metrics.rejectionCountsByClass[rejection.validationStatus] =
          (match.metrics.rejectionCountsByClass[rejection.validationStatus] ?? 0) + 1;
        if (rejection.validationStatus === 'rejected_suspicious') {
          auditService.record({
            actionId,
            actionPayload: action,
            matchId,
            participantId,
            reasonCode: rejection.reasonCode,
            sessionId
          });
        }
        return {
          ...outcome,
          evaluation,
          ordering: queuedSubmissions[0]
        };
      }

      const existingAcceptedAction = match.actionsByExpectedVersion.get(expectedVersion) ?? null;
      const nextAction = {
        actionId,
        expectedVersion,
        fingerprint,
        ingressSequence,
        participantId,
        serverReceivedAt,
        submittedAtServer: serverReceivedAt
      };
      const resolved = conflictResolutionService.resolve({
        existingAcceptedAction,
        nextAction
      });

      if (resolved.conflicted) {
        broadcastService.publishConflictResolved({
          matchId,
          rejectedActionIds: resolved.rejectedActionIds,
          resolvedAt: clock.now().toISOString(),
          winningActionId: resolved.winningAction.actionId
        });
        return {
          actionId,
          evaluation,
          ordering: queuedSubmissions[0],
          validationStatus: 'rejected_conflict',
          winningActionId: resolved.winningAction.actionId
        };
      }

      match.actionsByExpectedVersion.set(expectedVersion, nextAction);
      replayService.rememberAccepted(fingerprint);
      const orderedState = acceptedActionApplier.apply({
        action,
        actionId,
        currentState: match.state
      });
      rapidUpdateBatchDispatcher.enqueue({
        matchId,
        orderedState
      });
      const event = publishPendingBatch(match);
      match.recordedStateVersion = match.state.stateVersion;
      match.submissionHistory.push(nextAction);
      return {
        ...validationOutcomeSchema.accepted({
          actionId,
          stateVersion: match.state.stateVersion
        }),
        evaluation,
        event,
        ordering: queuedSubmissions[0]
      };
    },
    resolveDisconnectTimeout({ matchId, participantId, withinTimeoutWindow = true }) {
      const match = getMatch(matchId);
      const outcome = disconnectPolicy.resolve({
        matchId,
        participantId,
        withinTimeoutWindow
      });
      if (!withinTimeoutWindow) {
        match.state = {
          ...match.state,
          phase: 'timeout_resolved',
          updatedAt: outcome.resolvedAt
        };
      }
      return outcome;
    },
    subscribe(matchId, listener) {
      getMatch(matchId);
      return broadcastService.subscribe(matchId, listener);
    }
  };
}
