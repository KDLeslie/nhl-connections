/* Purpose: Select, persist, and replay authoritative UC-36 connection metadata for accepted submissions. */
import { ApiError } from '../api/error-handler.js';
import {
  cloneConnectionMetadataModel,
  createAcceptedConnectionMetadataSnapshot,
  createLiveAcceptedMetadataResult,
  createMatchHistoryMetadataEntry,
  normalizeMissingMetadataFields
} from '../models/connectionMetadataModels.js';
import {
  createAlternateEvidenceContext,
  createMetadataReviewFlag
} from '../models/connectionMetadataContextModels.js';
import { sortEvidenceCandidates } from './validation/validationEvidenceService.js';

function normalizeText(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function normalizeGameType(value) {
  return value === 'playoff' || value === 'regular_season' ? value : null;
}

function createContextKey({ gameType, seasonLabel, teamId }) {
  return `${teamId ?? ''}::${seasonLabel ?? ''}::${gameType ?? ''}`;
}

function getMissingFields({ gameType, seasonLabel, teamId }) {
  return normalizeMissingMetadataFields([
    ...(teamId ? [] : ['team']),
    ...(seasonLabel ? [] : ['season']),
    ...(gameType ? [] : ['game_type'])
  ]);
}

function formatMissingField(fieldName) {
  if (fieldName === 'game_type') {
    return 'game type';
  }

  return fieldName;
}

function createTransparencyNotice(missingFields) {
  const fieldList = missingFields.map(formatMissingField).join(', ');
  return `Connection accepted. Metadata is incomplete because ${fieldList} ${
    missingFields.length === 1 ? 'is' : 'are'
  } unavailable.`;
}

function toPrimaryMetadata(snapshot) {
  return {
    completenessStatus: snapshot.completenessStatus,
    gameType: snapshot.gameType,
    missingFields: [...snapshot.missingFields],
    seasonLabel: snapshot.seasonLabel,
    teamDisplayName: snapshot.teamDisplayName,
    teamId: snapshot.teamId
  };
}

function toAlternateContextResponse(context) {
  return {
    gameType: context.gameType,
    seasonLabel: context.seasonLabel,
    teamDisplayName: context.teamDisplayName,
    teamId: context.teamId
  };
}

function buildStoredResponses(record) {
  return {
    contexts: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      alternateContexts: record.alternateContexts.map(toAlternateContextResponse),
      primaryMetadata: {
        completenessStatus: record.snapshot.completenessStatus,
        gameType: record.snapshot.gameType,
        seasonLabel: record.snapshot.seasonLabel,
        teamDisplayName: record.snapshot.teamDisplayName,
        teamId: record.snapshot.teamId
      },
      submissionId: record.snapshot.submissionId
    },
    history: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      alternateContextCount: record.liveResult.alternateContextCount,
      matchesLiveAcceptedSnapshot: true,
      primaryMetadata: toPrimaryMetadata(record.snapshot),
      submissionId: record.snapshot.submissionId,
      ...(record.snapshot.transparencyNoticeText
        ? {
            transparencyNotice: record.snapshot.transparencyNoticeText
          }
        : {})
    },
    live: {
      acceptedPlayerId: record.snapshot.acceptedPlayerId,
      alternateContextCount: record.liveResult.alternateContextCount,
      historyRecorded: record.liveResult.historyRecorded,
      participantAudience: record.liveResult.participantAudience,
      primaryMetadata: toPrimaryMetadata(record.snapshot),
      submissionId: record.snapshot.submissionId,
      turnId: record.snapshot.turnId,
      ...(record.liveResult.transparencyNotice
        ? {
            transparencyNotice: record.liveResult.transparencyNotice
          }
        : {})
    }
  };
}

function buildAlternateContexts({
  metadataSnapshotId,
  primarySnapshot,
  qualifyingCandidates,
  validationEvidenceService
}) {
  const seenContextKeys = new Set([createContextKey(primarySnapshot)]);

  return [...qualifyingCandidates]
    .sort(sortEvidenceCandidates)
    .map((candidate, index) => ({
      contextOrder: index + 1,
      gameType: normalizeGameType(candidate.supportingGameType),
      seasonLabel: normalizeText(candidate.supportingSeasonLabel),
      teamDisplayName: validationEvidenceService.getTeamDisplayName(candidate.supportingTeamId),
      teamId: normalizeText(candidate.supportingTeamId)
    }))
    .filter((candidate) => candidate.teamId && candidate.seasonLabel && candidate.gameType)
    .filter((candidate) => {
      const contextKey = createContextKey(candidate);

      if (seenContextKeys.has(contextKey)) {
        return false;
      }

      seenContextKeys.add(contextKey);
      return true;
    })
    .map((candidate, index) =>
      createAlternateEvidenceContext({
        contextOrder: index + 1,
        gameType: candidate.gameType,
        metadataSnapshotId,
        seasonLabel: candidate.seasonLabel,
        teamDisplayName: candidate.teamDisplayName,
        teamId: candidate.teamId
      })
    );
}

/**
 * Create the UC-36 metadata orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   connectionMetadataAccessService: ReturnType<import('./connectionMetadataAccessService.js').createConnectionMetadataAccessService>,
 *   connectionMetadataRepository: ReturnType<import('./connectionMetadataRepository.js').createConnectionMetadataRepository>,
 *   validationEvidenceService: ReturnType<import('./validation/validationEvidenceService.js').createValidationEvidenceService>
 * }} options
 */
export function createConnectionMetadataService({
  clock,
  connectionMetadataAccessService,
  connectionMetadataRepository,
  validationEvidenceService
}) {
  function getStoredRecordOrThrow({ matchId, submissionId }) {
    const record = connectionMetadataRepository.getAcceptedMetadataRecord(submissionId);

    if (!record || record.snapshot.matchId !== matchId) {
      throw new ApiError({
        errorCode: 'connection_metadata_not_found',
        message: 'No accepted connection metadata exists for this submission.',
        status: 404
      });
    }

    return record;
  }

  return {
    getAlternateContexts({ actor, matchId, participantId, submissionId }) {
      const { submission } = connectionMetadataAccessService.assertCanViewSubmissionMetadata({
        actor,
        matchId,
        participantId,
        submissionId
      });

      if (submission.outcome !== 'accepted') {
        throw new ApiError({
          errorCode: 'connection_metadata_not_found',
          message: 'No accepted connection metadata exists for this submission.',
          status: 404
        });
      }

      const record = getStoredRecordOrThrow({ matchId, submissionId });
      return {
        body: buildStoredResponses(record).contexts,
        status: 200
      };
    },
    getHistoricalMetadata({ actor, matchId, participantId, submissionId }) {
      const { submission } = connectionMetadataAccessService.assertCanViewSubmissionMetadata({
        actor,
        matchId,
        participantId,
        submissionId
      });

      if (submission.outcome !== 'accepted') {
        throw new ApiError({
          errorCode: 'connection_metadata_not_found',
          message: 'No accepted connection metadata exists for this submission.',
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
      return connectionMetadataRepository.getLatencySummary();
    },
    getStoredRecord(submissionId) {
      return connectionMetadataRepository.getAcceptedMetadataRecord(submissionId);
    },
    listLatencyObservations() {
      return connectionMetadataRepository.listLatencyObservations();
    },
    recordAcceptedConnectionMetadata({
      acceptedPlayerId,
      evidenceReference,
      matchId,
      qualifyingCandidates,
      submissionId,
      turnId,
      validatedAt
    }) {
      const teamId = normalizeText(evidenceReference.teamId);
      const seasonLabel = normalizeText(evidenceReference.seasonLabel);
      const gameType = normalizeGameType(evidenceReference.gameType);
      const missingFields = getMissingFields({
        gameType,
        seasonLabel,
        teamId
      });
      const transparencyNoticeText =
        missingFields.length > 0 ? createTransparencyNotice(missingFields) : null;
      const displayedAt = clock.now().toISOString();
      const snapshot = createAcceptedConnectionMetadataSnapshot({
        acceptedPlayerId,
        completenessStatus: missingFields.length > 0 ? 'incomplete' : 'complete',
        displayedAt,
        gameType,
        matchId,
        missingFields,
        seasonLabel,
        submissionId,
        teamDisplayName: evidenceReference.teamDisplayName,
        teamId,
        transparencyNoticeText,
        turnId
      });
      const alternateContexts = buildAlternateContexts({
        metadataSnapshotId: snapshot.metadataSnapshotId,
        primarySnapshot: snapshot,
        qualifyingCandidates,
        validationEvidenceService
      });
      const liveResult = createLiveAcceptedMetadataResult({
        acceptedPlayerId,
        alternateContextCount: alternateContexts.length,
        matchId,
        primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
        publishedAt: displayedAt,
        submissionId,
        transparencyNotice: transparencyNoticeText
      });
      const historyEntry = createMatchHistoryMetadataEntry({
        matchId,
        primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
        submissionId
      });
      const reviewFlag =
        missingFields.length > 0
          ? createMetadataReviewFlag({
              metadataSnapshotId: snapshot.metadataSnapshotId,
              missingFields,
              recordedAt: displayedAt
            })
          : null;

      const record = connectionMetadataRepository.saveAcceptedMetadata({
        alternateContexts,
        historyEntry,
        liveResult,
        reviewFlag,
        snapshot
      });

      connectionMetadataRepository.recordLatencyObservation({
        acceptedAt: validatedAt,
        displayLatencyMs: Date.parse(displayedAt) - Date.parse(validatedAt),
        publishedAt: displayedAt,
        submissionId
      });

      return cloneConnectionMetadataModel(buildStoredResponses(record).live);
    },
    recordLatencyObservation(latencyObservation) {
      return connectionMetadataRepository.recordLatencyObservation(latencyObservation);
    }
  };
}
