/* Purpose: Select, persist, and replay authoritative UC-39 connection explanations for accepted submissions. */
import { ApiError } from '../api/error-handler.js';
import {
  cloneConnectionExplanationModel,
  createAcceptedConnectionExplanationSnapshot,
  createLiveAcceptedExplanationResult,
  createSupportingEvidenceRecord,
  normalizeMissingExplanationFields
} from '../models/connectionExplanationModels.js';
import {
  createExplanationWarningRecord,
  createMatchHistoryExplanationEntry,
  createSupportingRecordView
} from '../models/connectionExplanationViewModels.js';

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeGameType(value) {
  return value === 'playoff' || value === 'regular_season' ? value : null;
}

function formatGameType(gameType) {
  return gameType.replace('_', ' ');
}

function formatExplanationText({ gameType, seasonLabel, teamDisplayName, teamId }) {
  if (!gameType || !seasonLabel || (!teamDisplayName && !teamId)) {
    return null;
  }

  const teamLabel = teamDisplayName ?? teamId;
  return `Connection accepted: both players were teammates on ${teamLabel} during the ${seasonLabel} ${formatGameType(
    gameType
  )}.`;
}

function formatMissingField(fieldName) {
  if (fieldName === 'game_type') {
    return 'game type';
  }

  if (fieldName === 'explanation_text') {
    return 'detailed explanation text';
  }

  return fieldName;
}

function getWarningType(coreMissingFields, explanationText) {
  const allCoreFieldsMissing = ['team', 'season', 'game_type'].every((fieldName) =>
    coreMissingFields.includes(fieldName)
  );

  if (allCoreFieldsMissing || (coreMissingFields.length === 0 && !explanationText)) {
    return 'explanation_unavailable';
  }

  return 'explanation_incomplete';
}

function buildTransparencyWarning({ explanationText, missingFields }) {
  const coreMissingFields = normalizeMissingExplanationFields(
    missingFields.filter((fieldName) => fieldName !== 'explanation_text')
  );
  const warningType = getWarningType(coreMissingFields, explanationText);

  if (warningType === 'explanation_unavailable') {
    return {
      warningText:
        'Connection accepted. Detailed explanation text could not be produced after acceptance.',
      warningType
    };
  }

  const fieldList = missingFields.map(formatMissingField).join(', ');
  return {
    warningText: `Connection accepted. Explanation is incomplete because ${fieldList} ${
      missingFields.length === 1 ? 'is' : 'are'
    } unavailable.`,
    warningType
  };
}

function toPrimaryExplanation(snapshot) {
  return {
    completenessStatus: snapshot.completenessStatus,
    explanationText: snapshot.explanationText,
    gameType: snapshot.gameType,
    missingFields: [...snapshot.missingFields],
    seasonLabel: snapshot.seasonLabel,
    teamDisplayName: snapshot.teamDisplayName,
    teamId: snapshot.teamId
  };
}

function toSupportingRecord(record) {
  return {
    explanationText: record.explanationText,
    gameType: record.gameType,
    seasonLabel: record.seasonLabel,
    teamDisplayName: record.teamDisplayName,
    teamId: record.teamId
  };
}

function buildStoredResponses(record) {
  const primaryRecord = record.supportingRecords.find((supportingRecord) => supportingRecord.isPrimary);
  const additionalSupportingRecords = record.supportingRecords
    .filter((supportingRecord) => !supportingRecord.isPrimary)
    .map(toSupportingRecord);

  return {
    history: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      additionalSupportingRecordCount: additionalSupportingRecords.length,
      matchesLiveAcceptedSnapshot: true,
      primaryExplanation: toPrimaryExplanation(record.snapshot),
      submissionId: record.snapshot.submissionId,
      ...(record.warningRecord
        ? {
            transparencyWarning: record.warningRecord.warningText
          }
        : {})
    },
    live: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      additionalSupportingRecordCount: additionalSupportingRecords.length,
      historyRecorded: record.liveResult.historyRecorded,
      nextTurnReady: record.liveResult.nextTurnReady,
      participantAudience: record.liveResult.participantAudience,
      primaryExplanation: toPrimaryExplanation(record.snapshot),
      submissionId: record.snapshot.submissionId,
      turnId: record.snapshot.turnId,
      ...(record.warningRecord
        ? {
            transparencyWarning: record.warningRecord.warningText
          }
        : {})
    },
    supportingRecords: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      primaryExplanation: toSupportingRecord(primaryRecord ?? record.snapshot),
      submissionId: record.snapshot.submissionId,
      supportingRecords: additionalSupportingRecords
    }
  };
}

function createAdditionalSupportingRecordViews({ alternateContexts, explanationSnapshotId }) {
  return alternateContexts.map((alternateContext, index) =>
    createSupportingRecordView({
      explanationSnapshotId,
      explanationText: formatExplanationText({
        gameType: normalizeGameType(alternateContext.gameType),
        seasonLabel: normalizeText(alternateContext.seasonLabel),
        teamDisplayName: normalizeText(alternateContext.teamDisplayName),
        teamId: normalizeText(alternateContext.teamId)
      }),
      gameType: normalizeGameType(alternateContext.gameType),
      isPrimary: false,
      recordOrder: index + 2,
      seasonLabel: normalizeText(alternateContext.seasonLabel),
      teamDisplayName: normalizeText(alternateContext.teamDisplayName),
      teamId: normalizeText(alternateContext.teamId)
    })
  );
}

function createSnapshotFromMetadataRecord({ clock, metadataRecord, submissionId }) {
  const teamId = normalizeText(metadataRecord.snapshot.teamId);
  const seasonLabel = normalizeText(metadataRecord.snapshot.seasonLabel);
  const gameType = normalizeGameType(metadataRecord.snapshot.gameType);
  const explanationText = formatExplanationText({
    gameType,
    seasonLabel,
    teamDisplayName: normalizeText(metadataRecord.snapshot.teamDisplayName),
    teamId
  });
  const missingFields = normalizeMissingExplanationFields([
    ...normalizeMissingExplanationFields(metadataRecord.snapshot.missingFields),
    ...(explanationText ? [] : ['explanation_text'])
  ]);

  return createAcceptedConnectionExplanationSnapshot({
    acceptedPlayerId: metadataRecord.snapshot.acceptedPlayerId,
    completenessStatus: missingFields.length > 0 ? 'incomplete' : 'complete',
    displayedAt: metadataRecord.snapshot.displayedAt ?? clock.now().toISOString(),
    explanationSnapshotId: metadataRecord.snapshot.metadataSnapshotId,
    explanationText,
    gameType,
    matchId: metadataRecord.snapshot.matchId,
    missingFields,
    seasonLabel,
    submissionId,
    teamDisplayName: normalizeText(metadataRecord.snapshot.teamDisplayName),
    teamId,
    turnId: metadataRecord.snapshot.turnId
  });
}

/**
 * Create the UC-39 explanation orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   connectionExplanationAccessService: ReturnType<import('./connectionExplanationAccessService.js').createConnectionExplanationAccessService>,
 *   connectionExplanationRepository: ReturnType<import('./connectionExplanationRepository.js').createConnectionExplanationRepository>,
 *   connectionMetadataService: ReturnType<import('./connectionMetadataService.js').createConnectionMetadataService>
 * }} options
 */
export function createConnectionExplanationService({
  clock,
  connectionExplanationAccessService,
  connectionExplanationRepository,
  connectionMetadataService
}) {
  function saveFromMetadataRecord(metadataRecord, { shouldRecordLatency = false, validatedAt } = {}) {
    const snapshot = createSnapshotFromMetadataRecord({
      clock,
      metadataRecord,
      submissionId: metadataRecord.snapshot.submissionId
    });
    const supportingEvidenceRecord = createSupportingEvidenceRecord({
      acceptedPlayerId: snapshot.acceptedPlayerId,
      gameType: snapshot.gameType,
      matchId: snapshot.matchId,
      seasonLabel: snapshot.seasonLabel,
      submissionId: snapshot.submissionId,
      supportingEvidenceRecordId: metadataRecord.snapshot.metadataSnapshotId,
      teamDisplayName: snapshot.teamDisplayName,
      teamId: snapshot.teamId
    });
    const primarySupportingRecord = createSupportingRecordView({
      explanationSnapshotId: snapshot.explanationSnapshotId,
      explanationText: snapshot.explanationText,
      gameType: snapshot.gameType,
      isPrimary: true,
      recordOrder: 1,
      seasonLabel: snapshot.seasonLabel,
      teamDisplayName: snapshot.teamDisplayName,
      teamId: snapshot.teamId
    });
    const additionalSupportingRecords = createAdditionalSupportingRecordViews({
      alternateContexts: metadataRecord.alternateContexts ?? [],
      explanationSnapshotId: snapshot.explanationSnapshotId
    });
    const supportingRecords = [primarySupportingRecord, ...additionalSupportingRecords];
    const warningDetails =
      snapshot.missingFields.length > 0
        ? buildTransparencyWarning({
            explanationText: snapshot.explanationText,
            missingFields: snapshot.missingFields
          })
        : null;
    const warningRecord = warningDetails
      ? createExplanationWarningRecord({
          explanationSnapshotId: snapshot.explanationSnapshotId,
          missingFields: snapshot.missingFields,
          recordedAt: snapshot.displayedAt,
          warningText: warningDetails.warningText,
          warningType: warningDetails.warningType
        })
      : null;
    const liveResult = createLiveAcceptedExplanationResult({
      acceptedPlayerId: snapshot.acceptedPlayerId,
      additionalSupportingRecordCount: additionalSupportingRecords.length,
      historyRecorded: true,
      liveResultId: metadataRecord.liveResult.liveResultId,
      matchId: snapshot.matchId,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      publishedAt: snapshot.displayedAt,
      submissionId: snapshot.submissionId,
      transparencyWarning: warningDetails?.warningText ?? null
    });
    const historyEntry = createMatchHistoryExplanationEntry({
      historyEntryId: metadataRecord.historyEntry.historyEntryId,
      matchId: snapshot.matchId,
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      submissionId: snapshot.submissionId
    });
    const record = connectionExplanationRepository.saveAcceptedExplanation({
      historyEntry,
      liveResult,
      snapshot,
      supportingEvidenceRecord,
      supportingRecords,
      warningRecord
    });

    if (shouldRecordLatency && validatedAt) {
      connectionExplanationRepository.recordLatencyObservation({
        acceptedAt: validatedAt,
        displayLatencyMs: Date.parse(snapshot.displayedAt) - Date.parse(validatedAt),
        publishedAt: snapshot.displayedAt,
        submissionId: snapshot.submissionId
      });
    }

    return record;
  }

  function getStoredRecordOrThrow({ matchId, submissionId }) {
    const existingRecord = connectionExplanationRepository.getAcceptedExplanationRecord(submissionId);

    if (existingRecord && existingRecord.snapshot.matchId === matchId) {
      return existingRecord;
    }

    const metadataRecord = connectionMetadataService.getStoredRecord(submissionId);
    if (!metadataRecord || metadataRecord.snapshot.matchId !== matchId) {
      throw new ApiError({
        errorCode: 'connection_explanation_not_found',
        message: 'No accepted connection explanation exists for this submission.',
        status: 404
      });
    }

    return saveFromMetadataRecord(metadataRecord);
  }

  return {
    getHistoricalExplanation({ actor, matchId, participantId, submissionId }) {
      const { submission } = connectionExplanationAccessService.assertCanViewSubmissionExplanation({
        actor,
        matchId,
        participantId,
        submissionId
      });

      if (submission.outcome !== 'accepted') {
        throw new ApiError({
          errorCode: 'connection_explanation_not_found',
          message: 'No accepted connection explanation exists for this submission.',
          status: 404
        });
      }

      const record = getStoredRecordOrThrow({ matchId, submissionId });
      return {
        body: buildStoredResponses(record).history,
        status: 200
      };
    },
    getLatencySummary() {
      return connectionExplanationRepository.getLatencySummary();
    },
    getStoredRecord(submissionId) {
      return connectionExplanationRepository.getAcceptedExplanationRecord(submissionId);
    },
    getSupportingRecords({ actor, matchId, participantId, submissionId }) {
      const { submission } = connectionExplanationAccessService.assertCanViewSubmissionExplanation({
        actor,
        matchId,
        participantId,
        submissionId
      });

      if (submission.outcome !== 'accepted') {
        throw new ApiError({
          errorCode: 'connection_explanation_not_found',
          message: 'No accepted connection explanation exists for this submission.',
          status: 404
        });
      }

      const record = getStoredRecordOrThrow({ matchId, submissionId });
      return {
        body: buildStoredResponses(record).supportingRecords,
        status: 200
      };
    },
    listLatencyObservations() {
      return connectionExplanationRepository.listLatencyObservations();
    },
    recordAcceptedConnectionExplanation({
      acceptedPlayerId,
      evidenceReference,
      matchId,
      qualifyingCandidates,
      submissionId,
      turnId,
      validatedAt
    }) {
      // FR-001, FR-001a, FR-001b, FR-001c: derive and persist one authoritative accepted explanation.
      const metadataRecord =
        connectionMetadataService.getStoredRecord(submissionId) ??
        (() => {
          connectionMetadataService.recordAcceptedConnectionMetadata({
            acceptedPlayerId,
            evidenceReference,
            matchId,
            qualifyingCandidates,
            submissionId,
            turnId,
            validatedAt
          });

          return connectionMetadataService.getStoredRecord(submissionId);
        })();

      if (!metadataRecord) {
        throw new ApiError({
          errorCode: 'connection_explanation_unavailable',
          message: 'Accepted connection explanation could not be recorded.',
          status: 503
        });
      }

      const record = saveFromMetadataRecord(metadataRecord, {
        shouldRecordLatency: true,
        validatedAt
      });
      // FR-003 and FR-013: live and history responses replay the same stored snapshot payload.
      return cloneConnectionExplanationModel(buildStoredResponses(record).live);
    },
    recordLatencyObservation(latencyObservation) {
      return connectionExplanationRepository.recordLatencyObservation(latencyObservation);
    }
  };
}
