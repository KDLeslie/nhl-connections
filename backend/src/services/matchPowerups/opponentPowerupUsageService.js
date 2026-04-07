/* Purpose: Orchestrate UC-16 authoritative opponent usage outcomes, live notices, reconnect summaries, and non-live review records. */

import { randomUUID } from 'node:crypto';
import { createOpponentPowerupUsageOutcome } from '../../models/matchPowerups/opponentPowerupUsageOutcome.js';
import { createOpponentUsageDeliveryRecord } from '../../models/matchPowerups/opponentUsageDeliveryRecord.js';
import { createReceivingMatchViewProjection } from '../../models/matchPowerups/receivingMatchViewProjection.js';

function clone(value) {
  return structuredClone(value);
}

/**
 * Create the UC-16 opponent usage orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   opponentPowerupUsageGateway: ReturnType<import('../../realtime/opponentPowerupUsageGateway.js').createOpponentPowerupUsageGateway>,
 *   opponentUsageAudienceService: ReturnType<import('./opponentUsageAudienceService.js').createOpponentUsageAudienceService>,
 *   opponentUsagePresentationService: ReturnType<import('./opponentUsagePresentationService.js').createOpponentUsagePresentationService>,
 *   opponentUsageReconnectService: ReturnType<import('./opponentUsageReconnectService.js').createOpponentUsageReconnectService>,
 *   opponentUsageReviewService: ReturnType<import('./opponentUsageReviewService.js').createOpponentUsageReviewService>
 * }} options
 */
export function createOpponentPowerupUsageService({
  clock,
  opponentPowerupUsageGateway,
  opponentUsageAudienceService,
  opponentUsagePresentationService,
  opponentUsageReconnectService,
  opponentUsageReviewService
}) {
  const matchRuntimeById = new Map();

  function getOrCreateRuntime({
    matchId,
    participants = [],
    stateSnapshot = {},
    stateVersion = 0
  }) {
    const existing = matchRuntimeById.get(matchId);
    if (existing) {
      for (const participantId of participants) {
        existing.participants.add(participantId);
      }

      if (Number.isInteger(stateVersion) && stateVersion > existing.lastStateVersion) {
        existing.lastStateVersion = stateVersion;
        existing.lastStateSnapshot = clone(stateSnapshot);
      }

      return existing;
    }

    const runtime = {
      deliveryRecords: [],
      lastStateSnapshot: clone(stateSnapshot),
      lastStateVersion: Number.isInteger(stateVersion) ? stateVersion : 0,
      outcomesById: new Map(),
      participants: new Set(participants),
      preferredPresentationByParticipant: new Map(),
      projectionsByOutcomeId: new Map(),
      reviewRecordsByOutcomeId: new Map(),
      sequenceNumber: 0
    };

    matchRuntimeById.set(matchId, runtime);
    return runtime;
  }

  function toUsagePayload({
    activationRequestId,
    outcome,
    projection,
    presentation,
    publishedAt,
    recipientParticipantId
  }) {
    return {
      activationRequestId,
      affectedView: {
        availableActionsChanged: projection.availableActionsChanged,
        chainStateChanged: projection.chainStateChanged,
        timerStateChanged: projection.timerStateChanged,
        turnStateChanged: projection.turnStateChanged
      },
      authoritativeStateVersion: outcome.authoritativeStateVersion,
      effectSummary: presentation.effectText,
      headlineText: presentation.headlineText,
      initiatingParticipantId: outcome.initiatingParticipantId,
      ...(typeof outcome.initiatingParticipantDisplayName === 'string' &&
      outcome.initiatingParticipantDisplayName.length > 0
        ? { initiatingParticipantDisplayName: outcome.initiatingParticipantDisplayName }
        : {}),
      matchId: outcome.matchId,
      powerupId: outcome.powerupId,
      presentationMode: presentation.variantType,
      publishedAt,
      recipientParticipantId,
      sequenceNumber: outcome.sequenceNumber,
      usageOutcomeId: outcome.usageOutcomeId
    };
  }

  return {
    /**
     * Seed participant membership and baseline state for one match runtime.
     * @param {{ matchId: string, participants: string[], state?: Record<string, unknown>, stateVersion?: number }} input
     */
    seedMatch({
      matchId,
      participants,
      state = {},
      stateVersion = 0
    }) {
      getOrCreateRuntime({
        matchId,
        participants,
        stateSnapshot: state,
        stateVersion
      });
    },

    /**
     * Determine whether a participant belongs to a known match runtime.
     * @param {{ matchId: string, participantId: string }} input
     */
    hasMatchParticipant({
      matchId,
      participantId
    }) {
      const runtime = matchRuntimeById.get(matchId);
      return Boolean(runtime?.participants.has(participantId));
    },

    /**
     * Override one recipient presentation mode for deterministic fallback testing.
     * @param {{ matchId: string, participantId: string, presentationMode: 'rich_notice' | 'text_fallback' }} input
     */
    setPreferredPresentationMode({
      matchId,
      participantId,
      presentationMode
    }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime || !runtime.participants.has(participantId)) {
        return false;
      }

      runtime.preferredPresentationByParticipant.set(participantId, presentationMode);
      return true;
    },

    /**
     * Record one successful powerup use and publish opponent-only live notices.
     * @param {{
     *   activationRequestId: string,
     *   authoritativeStateVersion: number,
     *   effectSummary: string,
     *   initiatingParticipantDisplayName?: string,
     *   initiatingParticipantId: string,
     *   matchId: string,
     *   participantConnectionStates?: Record<string, string>,
     *   participants: string[],
     *   powerupDisplayName: string,
     *   powerupId: string,
     *   projection?: {
     *     availableActionsChanged?: boolean,
     *     chainStateChanged?: boolean,
     *     timerStateChanged?: boolean,
     *     turnStateChanged?: boolean
     *   },
     *   stateSnapshot?: Record<string, unknown>
     * }} input
     */
    recordSuccessfulOutcome({
      activationRequestId,
      authoritativeStateVersion,
      effectSummary,
      initiatingParticipantDisplayName,
      initiatingParticipantId,
      matchId,
      participantConnectionStates = {},
      participants,
      powerupDisplayName,
      powerupId,
      projection = {},
      stateSnapshot = {}
    }) {
      const runtime = getOrCreateRuntime({
        matchId,
        participants,
        stateSnapshot,
        stateVersion: authoritativeStateVersion
      });

      const nowIso = clock.now().toISOString();
      const sanitizedEffectSummary = opponentUsagePresentationService.sanitizeText(effectSummary);
      runtime.sequenceNumber += 1;

      const usageOutcome = createOpponentPowerupUsageOutcome({
        activationRequestId,
        authoritativeStateVersion,
        createdAt: nowIso,
        effectSummary: sanitizedEffectSummary,
        initiatingParticipantId,
        initiatingParticipantDisplayName,
        matchId,
        powerupId,
        sequenceNumber: runtime.sequenceNumber,
        usageOutcomeId: `opponent-usage-${randomUUID()}`
      });
      const receivingView = createReceivingMatchViewProjection({
        availableActionsChanged: projection.availableActionsChanged ?? true,
        chainStateChanged: projection.chainStateChanged ?? false,
        projectedStateVersion: authoritativeStateVersion,
        timerStateChanged: projection.timerStateChanged ?? true,
        turnStateChanged: projection.turnStateChanged ?? true,
        usageOutcomeId: usageOutcome.usageOutcomeId
      });
      const reviewRecord = opponentUsageReviewService.createRecord({
        authoritativeStateVersion,
        initiatingParticipantId,
        initiatingParticipantDisplayName,
        matchId,
        powerupDisplayName,
        powerupId,
        recordedAt: nowIso,
        sequenceNumber: usageOutcome.sequenceNumber,
        usageOutcomeId: usageOutcome.usageOutcomeId,
        usageSummary: sanitizedEffectSummary
      });

      runtime.outcomesById.set(usageOutcome.usageOutcomeId, usageOutcome);
      runtime.projectionsByOutcomeId.set(usageOutcome.usageOutcomeId, receivingView);
      runtime.reviewRecordsByOutcomeId.set(usageOutcome.usageOutcomeId, reviewRecord);

      const recipientIds = opponentUsageAudienceService.resolveLiveRecipients({
        initiatingParticipantId,
        participants: [...runtime.participants]
      });

      const deliveryRecords = [];

      for (const recipientParticipantId of recipientIds) {
        const connected = participantConnectionStates[recipientParticipantId] !== 'temporarily_disconnected';
        const preferredMode = runtime.preferredPresentationByParticipant.get(recipientParticipantId) ?? null;
        const presentation = opponentUsagePresentationService.buildPresentation({
          effectSummary: usageOutcome.effectSummary,
          initiatingParticipantId: usageOutcome.initiatingParticipantId,
          initiatingParticipantDisplayName: usageOutcome.initiatingParticipantDisplayName,
          powerupDisplayName,
          preferredMode,
          publishedAt: nowIso,
          recipientParticipantId,
          usageOutcomeId: usageOutcome.usageOutcomeId
        });

        const deliveryRecord = createOpponentUsageDeliveryRecord({
          deliveredAt: connected ? nowIso : null,
          deliveryMode: 'live_notice',
          deliveryRecordId: `opponent-usage-delivery-${randomUUID()}`,
          deliveryStatus: connected ? 'delivered' : 'missed_due_to_disconnect',
          recipientParticipantId,
          recipientRole: connected ? 'connected_opponent' : 'reconnecting_opponent',
          usageOutcomeId: usageOutcome.usageOutcomeId
        });

        runtime.deliveryRecords.push(deliveryRecord);
        deliveryRecords.push(deliveryRecord);

        if (connected) {
          opponentPowerupUsageGateway.publishOpponentPowerupUsage(
            toUsagePayload({
              activationRequestId,
              outcome: usageOutcome,
              projection: receivingView,
              presentation,
              publishedAt: nowIso,
              recipientParticipantId
            })
          );
        }
      }

      return {
        deliveryRecords: clone(deliveryRecords),
        outcome: clone(usageOutcome),
        reviewRecord: clone(reviewRecord)
      };
    },

    /**
     * Return non-live review records for one match in authoritative order.
     * @param {{ matchId: string }} input
     */
    getReviewRecords({ matchId }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime) {
        return [];
      }

      return clone(
        opponentUsageReviewService.sortRecords([...runtime.reviewRecordsByOutcomeId.values()])
      );
    },

    /**
     * Return reconnect-time summaries that replace missed live notices.
     * @param {{
     *   matchId: string,
     *   participantId: string,
     *   stateSnapshot?: Record<string, unknown>,
     *   stateVersion?: number
     * }} input
     */
    getReconnectSummary({
      matchId,
      participantId,
      stateSnapshot = {},
      stateVersion = 0
    }) {
      const runtime = getOrCreateRuntime({
        matchId,
        participants: [participantId],
        stateSnapshot,
        stateVersion
      });

      const publishedAt = clock.now().toISOString();
      const summaries = opponentUsageReconnectService.createSummaries({
        deliveryRecords: runtime.deliveryRecords,
        outcomesById: runtime.outcomesById,
        participantId,
        publishedAt
      });

      for (const summary of summaries) {
        opponentPowerupUsageGateway.publishReconnectSummary({
          matchId,
          participantId,
          summary: clone(summary)
        });
      }

      return {
        matchId,
        participantId,
        resyncStatus: 'complete',
        stateSnapshot: clone(runtime.lastStateSnapshot),
        summaries: clone(summaries)
      };
    },

    /**
     * Return a debug snapshot for deterministic UC-16 tests.
     * @param {{ matchId: string }} input
     */
    getDebugSnapshot({ matchId }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime) {
        return null;
      }

      return {
        deliveryRecords: clone(runtime.deliveryRecords),
        lastStateSnapshot: clone(runtime.lastStateSnapshot),
        lastStateVersion: runtime.lastStateVersion,
        outcomes: clone([...runtime.outcomesById.values()]),
        participants: [...runtime.participants],
        projections: clone([...runtime.projectionsByOutcomeId.values()]),
        reviewRecords: clone([...runtime.reviewRecordsByOutcomeId.values()]),
        sequenceNumber: runtime.sequenceNumber
      };
    }
  };
}
