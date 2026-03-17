/* Purpose: Orchestrate authoritative UC-35 identity resolution, evidence checks, outcomes, and audit state. */
import { ApiError } from '../../api/error-handler.js';

function buildAcceptedEvent({
  canonicalPlayerId,
  connectionExplanation,
  connectionMetadata,
  participantId,
  responseBody,
  submissionId
}) {
  return {
    canonicalPlayerId,
    connectionExplanation,
    connectionMetadata,
    evidenceSummary: { ...responseBody.evidenceSummary },
    participantId,
    stateChanged: true,
    submissionId,
    turnAdvanced: true,
    validationStatus: 'accepted'
  };
}

function buildRejectedEvent({ canonicalPlayerId, participantId, submissionId }) {
  return {
    canonicalPlayerId,
    errors: [
      {
        message: 'No qualifying NHL teammate overlap was found. Submit a different player name.',
        reasonCode: 'no_qualifying_teammate_overlap'
      }
    ],
    participantId,
    stateChanged: false,
    submissionId,
    turnAdvanced: false,
    validationStatus: 'rejected'
  };
}

function buildAmbiguousEvent({ disambiguation, participantId, submissionId }) {
  return {
    disambiguation,
    participantId,
    stateChanged: false,
    submissionId,
    turnAdvanced: false,
    validationStatus: 'ambiguous'
  };
}

function buildUnavailableEvent({ participantId, retryContext, submissionId }) {
  return {
    participantId,
    retryContext,
    stateChanged: false,
    submissionId,
    turnAdvanced: false,
    validationStatus: 'validation_unavailable'
  };
}

/**
 * Create the UC-35 connection-validation orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   connectionExplanationChannel?: { publishAcceptedConnectionExplanation: ({ matchId: string, payload: Record<string, unknown> }) => unknown },
 *   connectionExplanationService?: { recordAcceptedConnectionExplanation: (options: Record<string, unknown>) => Record<string, unknown> | null },
 *   connectionMetadataChannel?: { publishAcceptedConnectionMetadata: ({ matchId: string, payload: Record<string, unknown> }) => unknown },
 *   connectionMetadataService?: { recordAcceptedConnectionMetadata: (options: Record<string, unknown>) => Record<string, unknown> | null },
 *   connectionValidationPublisher: ReturnType<import('../../realtime/connectionValidationPublisher.js').createConnectionValidationPublisher>,
 *   matchRuntimeService: ReturnType<import('./matchRuntimeService.js').createMatchRuntimeService>,
 *   nhlEvidenceLookupService: ReturnType<import('./nhlEvidenceLookupService.js').createNhlEvidenceLookupService>,
 *   playerIdentityResolutionService: ReturnType<import('./playerIdentityResolutionService.js').createPlayerIdentityResolutionService>,
 *   validationEvidenceService: ReturnType<import('./validationEvidenceService.js').createValidationEvidenceService>,
 *   validationLatencyMetricsService: ReturnType<import('./validationLatencyMetricsService.js').createValidationLatencyMetricsService>
 * }} options
 */
export function createConnectionValidationService({
  clock,
  connectionExplanationChannel = {
    publishAcceptedConnectionExplanation() {
      return null;
    }
  },
  connectionExplanationService = {
    recordAcceptedConnectionExplanation() {
      return null;
    }
  },
  connectionMetadataChannel = {
    publishAcceptedConnectionMetadata() {
      return null;
    }
  },
  connectionMetadataService = {
    recordAcceptedConnectionMetadata() {
      return null;
    }
  },
  connectionValidationPublisher,
  matchRuntimeService,
  nhlEvidenceLookupService,
  playerIdentityResolutionService,
  validationEvidenceService,
  validationLatencyMetricsService
}) {
  function createDisambiguationPayload(resolutionResult) {
    return {
      candidates: resolutionResult.candidates ?? [],
      expiresAt: new Date(Date.parse(resolutionResult.resolvedAt) + 60_000).toISOString()
    };
  }

  function finalizeAndPublish({
    eventPayload,
    matchId,
    outcome,
    response,
    snapshotAfter = null,
    submissionId
  }) {
    const finalizedSubmission = matchRuntimeService.finalizeSubmission({
      eventPayload,
      matchId,
      outcome,
      response,
      snapshotAfter,
      submissionId
    });

    if (eventPayload) {
      connectionValidationPublisher.publishValidationResult({
        matchId,
        payload: eventPayload
      });
    }

    return finalizedSubmission.response;
  }

  return {
    getEvidenceReference({ actor, matchId, participantId, submissionId }) {
      const { submission } = matchRuntimeService.resolveEvidenceViewer({
        actor,
        matchId,
        participantId,
        submissionId
      });

      if (submission.outcome !== 'accepted') {
        throw new ApiError({
          errorCode: 'validation_evidence_not_found',
          message: 'Evidence references are only available for accepted submissions.',
          status: 404
        });
      }

      const evidenceReference = validationEvidenceService.findBySubmissionId(submissionId);
      if (!evidenceReference) {
        throw new ApiError({
          errorCode: 'validation_evidence_not_found',
          message: 'No evidence reference exists for this submission.',
          status: 404
        });
      }

      return {
        body: {
          acceptedPlayerId: evidenceReference.acceptedPlayerId,
          evidenceSource: evidenceReference.evidenceSource,
          gameType: evidenceReference.gameType,
          recordedAt: evidenceReference.recordedAt,
          seasonLabel: evidenceReference.seasonLabel,
          submissionId,
          teamDisplayName: evidenceReference.teamDisplayName,
          teamId: evidenceReference.teamId,
          validationStatus: 'accepted'
        },
        status: 200
      };
    },
    submitConnection({ matchId, participantId, submissionId, submittedPlayerText, turnId }) {
      const existingSubmission = matchRuntimeService.getSubmission(matchId, submissionId);
      if (existingSubmission?.response) {
        return existingSubmission.response;
      }

      const match = matchRuntimeService.assertSubmissionContext({
        matchId,
        participantId,
        turnId
      });
      const receivedAt = clock.now().toISOString();
      matchRuntimeService.registerSubmission({
        matchId,
        participantId,
        receivedAt,
        submissionId,
        submittedPlayerText,
        turnId
      });

      const resolutionResult = playerIdentityResolutionService.resolvePlayerIdentity({
        currentPlayerId: match.currentPlayerId,
        occurredAt: receivedAt,
        submittedPlayerText
      });

      if (resolutionResult.resolutionStatus === 'ambiguous_blocked') {
        const response = {
          body: {
            disambiguation: createDisambiguationPayload(resolutionResult),
            stateChanged: false,
            submissionId,
            turnAdvanced: false,
            validationStatus: 'ambiguous'
          },
          status: 200
        };
        const eventPayload = buildAmbiguousEvent({
          disambiguation: response.body.disambiguation,
          participantId,
          submissionId
        });

        return finalizeAndPublish({
          eventPayload,
          matchId,
          outcome: 'blocked_ambiguous_identity',
          response,
          submissionId
        });
      }

      if (resolutionResult.resolutionStatus === 'not_found') {
        const validatedAt = clock.now().toISOString();
        const response = {
          body: {
            canonicalPlayerId: null,
            message:
              'No qualifying NHL teammate overlap was found. Submit a different player name.',
            reasonCode: 'no_qualifying_teammate_overlap',
            stateChanged: false,
            submissionId,
            turnAdvanced: false,
            validationStatus: 'rejected_no_evidence'
          },
          status: 409
        };
        const eventPayload = buildRejectedEvent({
          canonicalPlayerId: null,
          participantId,
          submissionId
        });
        validationLatencyMetricsService.recordOutcome({
          outcome: 'rejected_no_evidence',
          receivedAt,
          submissionId,
          validatedAt
        });

        return finalizeAndPublish({
          eventPayload,
          matchId,
          outcome: 'rejected_no_evidence',
          response,
          submissionId
        });
      }

      try {
        const lookupResult = nhlEvidenceLookupService.lookupEvidence({
          currentPlayerId: match.currentPlayerId,
          submittedCanonicalPlayerId: resolutionResult.canonicalPlayerId
        });

        if (lookupResult.qualifyingCandidates.length === 0) {
          const validatedAt = clock.now().toISOString();
          const response = {
            body: {
              canonicalPlayerId: resolutionResult.canonicalPlayerId,
              message:
                'No qualifying NHL teammate overlap was found. Submit a different player name.',
              reasonCode: 'no_qualifying_teammate_overlap',
              stateChanged: false,
              submissionId,
              turnAdvanced: false,
              validationStatus: 'rejected_no_evidence'
            },
            status: 409
          };
          const eventPayload = buildRejectedEvent({
            canonicalPlayerId: resolutionResult.canonicalPlayerId,
            participantId,
            submissionId
          });
          validationLatencyMetricsService.recordOutcome({
            outcome: 'rejected_no_evidence',
            receivedAt,
            submissionId,
            validatedAt
          });

          return finalizeAndPublish({
            eventPayload,
            matchId,
            outcome: 'rejected_no_evidence',
            response,
            submissionId
          });
        }

        const evidenceReference = validationEvidenceService.recordAcceptedEvidence({
          acceptedPlayerId: resolutionResult.canonicalPlayerId,
          currentPlayerId: match.currentPlayerId,
          qualifyingCandidates: lookupResult.qualifyingCandidates,
          submissionId
        });
        const validatedAt = clock.now().toISOString();
        const snapshotAfter = matchRuntimeService.updateAcceptedMatchState({
          acceptedPlayerId: resolutionResult.canonicalPlayerId,
          evaluatedAt: validatedAt,
          matchId
        });
        const connectionMetadata =
          connectionMetadataService.recordAcceptedConnectionMetadata({
            acceptedPlayerId: resolutionResult.canonicalPlayerId,
            evidenceReference,
            matchId,
            qualifyingCandidates: lookupResult.qualifyingCandidates,
            submissionId,
            turnId,
            validatedAt
          });
        const connectionExplanation =
          connectionExplanationService.recordAcceptedConnectionExplanation({
            acceptedPlayerId: resolutionResult.canonicalPlayerId,
            connectionMetadata,
            evidenceReference,
            matchId,
            qualifyingCandidates: lookupResult.qualifyingCandidates,
            submissionId,
            turnId,
            validatedAt
          });
        const response = {
          body: {
            canonicalPlayerId: resolutionResult.canonicalPlayerId,
            connectionExplanation,
            connectionMetadata,
            evidenceSummary: {
              evidenceSource: evidenceReference.evidenceSource,
              gameType: evidenceReference.gameType,
              seasonLabel: evidenceReference.seasonLabel,
              teamDisplayName: evidenceReference.teamDisplayName,
              teamId: evidenceReference.teamId
            },
            stateChanged: true,
            submissionId,
            turnAdvanced: true,
            validationStatus: 'accepted'
          },
          status: 202
        };
        const eventPayload = buildAcceptedEvent({
          canonicalPlayerId: resolutionResult.canonicalPlayerId,
          connectionExplanation,
          connectionMetadata,
          participantId,
          responseBody: response.body,
          submissionId
        });
        if (connectionMetadata) {
          connectionMetadataChannel.publishAcceptedConnectionMetadata({
            matchId,
            payload: connectionMetadata
          });
        }
        if (connectionExplanation) {
          connectionExplanationChannel.publishAcceptedConnectionExplanation({
            matchId,
            payload: connectionExplanation
          });
        }
        validationLatencyMetricsService.recordOutcome({
          outcome: 'accepted',
          receivedAt,
          submissionId,
          validatedAt
        });

        return finalizeAndPublish({
          eventPayload,
          matchId,
          outcome: 'accepted',
          response,
          snapshotAfter,
          submissionId
        });
      } catch (error) {
        if (
          !(error instanceof ApiError) ||
          error.errorCode !== 'nhl_validation_temporarily_unavailable'
        ) {
          throw error;
        }

        const response = {
          body: {
            message:
              'NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.',
            reasonCode: 'nhl_validation_temporarily_unavailable',
            retryContext: {
              retryMode: 'auto_retry_then_manual',
              stateExpectation: 'match_progress_unchanged'
            },
            stateChanged: false,
            submissionId,
            turnAdvanced: false,
            validationStatus: 'validation_unavailable'
          },
          status: 503
        };
        const eventPayload = buildUnavailableEvent({
          participantId,
          retryContext: response.body.retryContext,
          submissionId
        });

        return finalizeAndPublish({
          eventPayload,
          matchId,
          outcome: 'validation_unavailable',
          response,
          submissionId
        });
      }
    }
  };
}
