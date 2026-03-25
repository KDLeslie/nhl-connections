/* Purpose: Coordinate the UC-40 authoritative realtime runtime, APIs, and observability in one service. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import {
  createParticipantConnectionState,
  PARTICIPANT_CONNECTION_STATE
} from '../../models/realtime/participantConnectionState.js';
import { ROLES } from '../../security/roles.js';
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
  broadcastService = createMatchStateBroadcastService(),
  clock = {
    now: () => new Date()
  },
  conflictResolutionService = createConflictResolutionService(),
  disconnectionTimerPolicyService = createDisconnectionTimerPolicyService({
    clock
  }),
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
  rapidUpdateBatchDispatcher = createRapidUpdateBatchDispatcher(),
  rejoinResyncService = createRejoinResyncService(),
  reliabilitySummaryService = createReliabilitySummaryService()
} = {}) {
  const matches = new Map();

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
        displayName: participant.displayName ?? participant.participantId,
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
          resyncRecoveryDurationsMs: []
        },
        participants: initialParticipants,
        serverAvailability: 'available',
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
    getOperationalSignals(matchId, filters) {
      getMatch(matchId);
      return operationalSignalRepository.listByMatch(matchId, filters);
    },
    getReliabilitySummary(matchId) {
      return reliabilitySummaryService.summarize({
        match: getMatch(matchId)
      });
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
        throw outageActionRejectionService.createApiError();
      }

      const actionId = action.actionId ?? randomUUID();
      const expectedVersion = action.expectedVersion ?? match.state.stateVersion;
      const evaluation = actionValidityEvaluator.evaluate({
        action,
        actionId,
        match: {
          now: clock.now().toISOString(),
          state: match.state
        },
        participantId,
        sessionValid: true
      });

      if (!evaluation.valid) {
        return {
          actionId,
          evaluation,
          validationStatus: 'rejected_invalid'
        };
      }

      const existingAcceptedAction = match.actionsByExpectedVersion.get(expectedVersion) ?? null;
      const nextAction = {
        actionId,
        expectedVersion,
        participantId,
        submittedAtServer: clock.now().toISOString()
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
          validationStatus: 'rejected_conflict',
          winningActionId: resolved.winningAction.actionId
        };
      }

      match.actionsByExpectedVersion.set(expectedVersion, nextAction);
      const orderedState = orderingService.advance({
        appliedFromActionId: actionId,
        currentState: match.state,
        patch: {
          lastActionSummary: action.summary ?? null,
          phase: action.nextPhase ?? match.state.phase,
          scores: action.scores ?? match.state.scores,
          timerRemainingMs: action.timerRemainingMs ?? match.state.timerRemainingMs,
          turnOwnerParticipantId:
            action.nextTurnOwnerParticipantId ?? match.state.turnOwnerParticipantId
        }
      });
      rapidUpdateBatchDispatcher.enqueue({
        matchId,
        orderedState
      });
      const event = publishPendingBatch(match);
      match.recordedStateVersion = match.state.stateVersion;
      return {
        actionId,
        evaluation,
        event,
        stateVersion: match.state.stateVersion,
        validationStatus: 'accepted'
      };
    },
    subscribe(matchId, listener) {
      getMatch(matchId);
      return broadcastService.subscribe(matchId, listener);
    }
  };
}
