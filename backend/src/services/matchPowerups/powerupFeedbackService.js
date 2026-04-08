/* Purpose: Orchestrate UC-15 authoritative feedback outcomes, participant-scoped delivery, history, reconnect summaries, and fallback recovery. */

import { randomUUID } from 'node:crypto';
import { createAffectedMatchViewProjection } from '../../models/matchPowerups/affectedMatchViewProjection.js';
import { createFeedbackDeliveryRecord } from '../../models/matchPowerups/feedbackDeliveryRecord.js';
import { createPartialEffectDetail } from '../../models/matchPowerups/partialEffectDetail.js';
import { createPowerupFeedbackOutcome } from '../../models/matchPowerups/powerupFeedbackOutcome.js';

function clone(value) {
  return structuredClone(value);
}

function toHistorySummary({
  headlineMessage,
  effectSummary,
  partialEffectDetail
}) {
  if (!partialEffectDetail) {
    return `${headlineMessage} ${effectSummary}`.trim();
  }

  return (
    `${headlineMessage} ${effectSummary} ` +
    `Applied: ${partialEffectDetail.appliedEffects.join(', ')}. ` +
    `Not applied: ${partialEffectDetail.unappliedEffects.join(', ')}.`
  ).trim();
}

/**
 * Create the UC-15 authoritative feedback service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchPowerupFeedbackGateway: ReturnType<import('../../realtime/matchPowerupFeedbackGateway.js').createMatchPowerupFeedbackGateway>,
 *   powerupFallbackRecoveryService: ReturnType<import('./powerupFallbackRecoveryService.js').createPowerupFallbackRecoveryService>,
 *   powerupFeedbackAudienceService: ReturnType<import('./powerupFeedbackAudienceService.js').createPowerupFeedbackAudienceService>,
 *   powerupHistoryService: ReturnType<import('./powerupHistoryService.js').createPowerupHistoryService>,
 *   powerupReconnectSyncService: ReturnType<import('./powerupReconnectSyncService.js').createPowerupReconnectSyncService>
 * }} options
 */
export function createPowerupFeedbackService({
  clock,
  matchPowerupFeedbackGateway,
  powerupFallbackRecoveryService,
  powerupFeedbackAudienceService,
  powerupHistoryService,
  powerupReconnectSyncService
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

      if (Number.isInteger(stateVersion) && stateVersion >= existing.lastStateVersion) {
        existing.lastStateVersion = stateVersion;
        existing.lastStateSnapshot = clone(stateSnapshot);
      }

      return existing;
    }

    const runtime = {
      deliveryRecords: [],
      fallbackRecordsByOutcomeParticipant: new Map(),
      historyEntriesByOutcomeId: new Map(),
      lastStateSnapshot: clone(stateSnapshot),
      lastStateVersion: Number.isInteger(stateVersion) ? stateVersion : 0,
      outcomesById: new Map(),
      partialEffectsByOutcomeId: new Map(),
      participants: new Set(participants),
      projectionsByOutcomeId: new Map()
    };
    matchRuntimeById.set(matchId, runtime);
    return runtime;
  }

  function toFeedbackPayload({
    deliveryRecord,
    historyEntry,
    outcome,
    partialEffectDetail,
    projection,
    recipientParticipantId,
    publishedAt
  }) {
    const explicit = deliveryRecord.deliveryMode === 'live_explicit_message';
    return {
      activationRequestId: outcome.activationRequestId,
      affectedView: {
        availableActionsChanged: projection.availableActionsChanged,
        chainStateChanged: projection.chainStateChanged,
        historyChanged: projection.historyChanged,
        timerStateChanged: projection.timerStateChanged,
        turnStateChanged: projection.turnStateChanged
      },
      authoritativeStateVersion: outcome.authoritativeStateVersion,
      deliveryMode: explicit ? 'explicit_message' : 'state_only',
      effectSummary: explicit ? outcome.effectSummary : null,
      feedbackOutcomeId: outcome.feedbackOutcomeId,
      headlineMessage: explicit ? outcome.headlineMessage : null,
      historyEntryId: historyEntry.historyEntryId,
      initiatingParticipantId: outcome.initiatingParticipantId,
      ...(typeof outcome.initiatingParticipantDisplayName === 'string' &&
      outcome.initiatingParticipantDisplayName.length > 0
        ? { initiatingParticipantDisplayName: outcome.initiatingParticipantDisplayName }
        : {}),
      matchId: outcome.matchId,
      outcomeType: outcome.outcomeType,
      partialEffect: explicit && partialEffectDetail
        ? {
            appliedEffects: [...partialEffectDetail.appliedEffects],
            constraintReason: partialEffectDetail.constraintReason,
            unappliedEffects: [...partialEffectDetail.unappliedEffects]
          }
        : undefined,
      powerupId: outcome.powerupId,
      publishedAt,
      recipientMode: deliveryRecord.recipientRoleInOutcome,
      recipientParticipantId
    };
  }

  return {
    /**
     * Seed participant membership and baseline state for a match runtime.
     * @param {{
     *   matchId: string,
     *   participants: string[],
     *   state?: Record<string, unknown>,
     *   stateVersion?: number
     * }} input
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
     * Determine whether the participant is known to the feedback runtime for a match.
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
     * Record one successful powerup outcome and publish participant-scoped delivery events.
     * @param {{
     *   activationRequestId: string,
     *   affectedParticipantIds: string[],
     *   authoritativeStateVersion: number,
     *   directlyAffectedParticipantIds?: string[],
     *   effectSummary: string,
     *   initiatingParticipantDisplayName?: string,
     *   initiatingParticipantId: string,
     *   matchId: string,
     *   participantConnectionStates?: Record<string, string>,
     *   participants: string[],
     *   partialEffect?: {
     *     appliedEffects: string[],
     *     constraintReason: string,
     *     unappliedEffects: string[]
     *   } | null,
     *   powerupDisplayName: string,
     *   powerupId: string,
     *   projection?: {
     *     availableActionsChanged?: boolean,
     *     chainStateChanged?: boolean,
     *     historyChanged?: boolean,
     *     timerStateChanged?: boolean,
     *     turnStateChanged?: boolean
     *   },
     *   stateSnapshot?: Record<string, unknown>
     * }} input
     */
    recordSuccessfulOutcome({
      activationRequestId,
      affectedParticipantIds,
      authoritativeStateVersion,
      directlyAffectedParticipantIds = [],
      effectSummary,
      initiatingParticipantDisplayName,
      initiatingParticipantId,
      matchId,
      participantConnectionStates = {},
      participants,
      partialEffect = null,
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
      for (const participantId of affectedParticipantIds) {
        runtime.participants.add(participantId);
      }
      for (const participantId of Object.keys(participantConnectionStates)) {
        runtime.participants.add(participantId);
      }

      const partialEffectDetail = partialEffect
        ? createPartialEffectDetail({
            appliedEffects: partialEffect.appliedEffects,
            constraintReason: partialEffect.constraintReason,
            feedbackOutcomeId: `feedback-${randomUUID()}`,
            unappliedEffects: partialEffect.unappliedEffects
          })
        : null;
      const outcomeType = partialEffectDetail ? 'partial_effect' : 'full_effect';
      const feedbackOutcomeId = partialEffectDetail
        ? partialEffectDetail.feedbackOutcomeId
        : `feedback-${randomUUID()}`;
      const headlineMessage = partialEffectDetail
        ? `${powerupDisplayName} applied partially.`
        : `${powerupDisplayName} applied successfully.`;
      const nowIso = clock.now().toISOString();

      const outcome = createPowerupFeedbackOutcome({
        activationRequestId,
        authoritativeStateVersion,
        createdAt: nowIso,
        effectSummary,
        feedbackOutcomeId,
        hasPartialEffect: partialEffectDetail != null,
        headlineMessage,
        initiatingParticipantId,
        initiatingParticipantDisplayName,
        matchId,
        outcomeType,
        powerupId
      });
      const affectedProjection = createAffectedMatchViewProjection({
        authoritativeStateVersion,
        availableActionsChanged: projection.availableActionsChanged ?? true,
        chainStateChanged: projection.chainStateChanged ?? false,
        feedbackOutcomeId,
        historyChanged: projection.historyChanged ?? true,
        timerStateChanged: projection.timerStateChanged ?? true,
        turnStateChanged: projection.turnStateChanged ?? true
      });
      const historyEntry = powerupHistoryService.createEntry({
        feedbackOutcomeId,
        historySummary: toHistorySummary({
          effectSummary,
          headlineMessage,
          partialEffectDetail
        }),
        initiatingParticipantId,
        initiatingParticipantDisplayName,
        matchId,
        outcomeType,
        powerupId
      });

      runtime.outcomesById.set(outcome.feedbackOutcomeId, outcome);
      runtime.projectionsByOutcomeId.set(outcome.feedbackOutcomeId, affectedProjection);
      runtime.historyEntriesByOutcomeId.set(outcome.feedbackOutcomeId, historyEntry);
      if (partialEffectDetail) {
        runtime.partialEffectsByOutcomeId.set(outcome.feedbackOutcomeId, partialEffectDetail);
      }

      const audience = powerupFeedbackAudienceService.resolveAudience({
        directlyAffectedParticipantIds,
        initiatingParticipantId,
        participants: [...runtime.participants]
      });
      const directSet = new Set(audience.directlyAffectedParticipantIds);
      const explicitSet = new Set(audience.explicitRecipientIds);
      const createdDeliveryRecords = [];

      for (const participantId of runtime.participants) {
        const recipientRoleInOutcome = participantId === initiatingParticipantId
          ? 'initiating_player'
          : directSet.has(participantId)
            ? 'directly_affected_participant'
            : 'state_only_participant';
        const deliveryMode = explicitSet.has(participantId)
          ? 'live_explicit_message'
          : 'live_state_only';
        const disconnected =
          participantConnectionStates[participantId] === 'temporarily_disconnected';
        const deliveryStatus =
          disconnected && deliveryMode === 'live_explicit_message'
            ? 'missed_due_to_disconnect'
            : 'delivered';

        const deliveryRecord = createFeedbackDeliveryRecord({
          deliveredAt: deliveryStatus === 'delivered' ? nowIso : null,
          deliveryMode,
          deliveryRecordId: `delivery-${randomUUID()}`,
          deliveryStatus,
          feedbackOutcomeId: outcome.feedbackOutcomeId,
          recipientParticipantId: participantId,
          recipientRoleInOutcome
        });
        runtime.deliveryRecords.push(deliveryRecord);
        createdDeliveryRecords.push(deliveryRecord);

        if (deliveryStatus === 'delivered') {
          matchPowerupFeedbackGateway.publishPowerupFeedback(
            toFeedbackPayload({
              deliveryRecord,
              historyEntry,
              outcome,
              partialEffectDetail,
              projection: affectedProjection,
              publishedAt: nowIso,
              recipientParticipantId: participantId
            })
          );
        }
      }

      return {
        deliveryRecords: clone(createdDeliveryRecords),
        historyEntry: clone(historyEntry),
        outcome: clone(outcome)
      };
    },

    /**
     * Return participant-visible history entries for one match.
     * @param {{ matchId: string }} input
     */
    getHistory({ matchId }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime) {
        return [];
      }

      const entries = [...runtime.historyEntriesByOutcomeId.values()];
      entries.sort((left, right) => {
        const leftVersion = runtime.outcomesById.get(left.feedbackOutcomeId).authoritativeStateVersion;
        const rightVersion = runtime.outcomesById.get(right.feedbackOutcomeId).authoritativeStateVersion;

        if (leftVersion === rightVersion) {
          return left.recordedAt.localeCompare(right.recordedAt);
        }

        return leftVersion - rightVersion;
      });

      return clone(entries);
    },

    /**
     * Build reconnect summaries for one participant and return the current authoritative snapshot.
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
      stateSnapshot,
      stateVersion
    }) {
      const runtime = getOrCreateRuntime({
        matchId,
        participants: [participantId],
        stateSnapshot: stateSnapshot ?? {},
        stateVersion: Number.isInteger(stateVersion) ? stateVersion : 0
      });
      if (stateSnapshot && Number.isInteger(stateVersion) && stateVersion >= runtime.lastStateVersion) {
        runtime.lastStateSnapshot = clone(stateSnapshot);
        runtime.lastStateVersion = stateVersion;
      }

      const summaries = powerupReconnectSyncService.createSummaries({
        deliveryRecords: runtime.deliveryRecords,
        historyEntriesByOutcomeId: runtime.historyEntriesByOutcomeId,
        matchId,
        outcomesById: runtime.outcomesById,
        participantId
      });

      return {
        matchId,
        participantId,
        resyncStatus: 'complete',
        stateSnapshot: clone(runtime.lastStateSnapshot),
        summaries: clone(summaries)
      };
    },

    /**
     * Recover malformed or incomplete feedback presentation for one participant.
     * @param {{
     *   failureReason: 'malformed_payload' | 'incomplete_payload',
     *   feedbackOutcomeId: string,
     *   matchId: string,
     *   participantId: string,
     *   stateSnapshot?: Record<string, unknown>,
     *   stateVersion?: number
     * }} input
     */
    recoverFeedback({
      failureReason,
      feedbackOutcomeId,
      matchId,
      participantId,
      stateSnapshot,
      stateVersion
    }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime) {
        return null;
      }

      const outcome = runtime.outcomesById.get(feedbackOutcomeId);
      if (!outcome) {
        return null;
      }

      if (stateSnapshot && Number.isInteger(stateVersion) && stateVersion >= runtime.lastStateVersion) {
        runtime.lastStateSnapshot = clone(stateSnapshot);
        runtime.lastStateVersion = stateVersion;
      }

      const key = `${feedbackOutcomeId}:${participantId}`;
      const existingRecord = runtime.fallbackRecordsByOutcomeParticipant.get(key) ?? null;
      const correctedSummaryMessage = `${outcome.headlineMessage} ${outcome.effectSummary}`.trim();
      const fallbackRecord = powerupFallbackRecoveryService.createOrReuse({
        correctedSummaryMessage,
        existingRecord,
        failureReason,
        feedbackOutcomeId,
        matchId,
        participantId,
        reconciledStateVersion: runtime.lastStateVersion
      });
      runtime.fallbackRecordsByOutcomeParticipant.set(key, fallbackRecord);

      outcome.outcomeType = 'fallback_recovered';
      const historyEntry = runtime.historyEntriesByOutcomeId.get(feedbackOutcomeId);
      if (historyEntry) {
        historyEntry.outcomeType = 'fallback_recovered';
      }

      return {
        authoritativeStateVersion: runtime.lastStateVersion,
        fallbackNoticeText: fallbackRecord.fallbackNoticeText,
        feedbackOutcomeId,
        outcomeType: 'fallback_recovered',
        refreshStatus: fallbackRecord.refreshStatus,
        stalePresentationCleared: fallbackRecord.stalePresentationCleared,
        stateSnapshot: clone(runtime.lastStateSnapshot),
        summaryMessage: correctedSummaryMessage
      };
    },

    /**
     * Return a debug snapshot of UC-15 runtime state for tests.
     * @param {{ matchId: string }} input
     */
    getDebugSnapshot({ matchId }) {
      const runtime = matchRuntimeById.get(matchId);
      if (!runtime) {
        return null;
      }

      return {
        deliveryRecords: clone(runtime.deliveryRecords),
        fallbackRecords: clone([...runtime.fallbackRecordsByOutcomeParticipant.values()]),
        historyEntries: clone([...runtime.historyEntriesByOutcomeId.values()]),
        lastStateSnapshot: clone(runtime.lastStateSnapshot),
        lastStateVersion: runtime.lastStateVersion,
        outcomes: clone([...runtime.outcomesById.values()]),
        partialEffects: clone([...runtime.partialEffectsByOutcomeId.values()]),
        participants: [...runtime.participants],
        projections: clone([...runtime.projectionsByOutcomeId.values()])
      };
    }
  };
}
