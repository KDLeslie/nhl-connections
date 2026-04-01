/* Purpose: Build read-only optimal-solution review responses from completed practice attempts. */
import { getTeamDisplayNameById } from '../../services/validation/nhlTeamDirectory.js';
import { sortEvidenceCandidates } from '../../services/validation/validationEvidenceService.js';
import { PRACTICE_ATTEMPT_STATUS } from '../types.js';

const INVALID_OR_INCOMPLETE_MESSAGE =
  'The optimal solution is unavailable until this practice attempt is completed or given up.';
const TEMPORARY_UNAVAILABLE_MESSAGE =
  'The optimal solution is temporarily unavailable. Please retry.';
const CLOSED_MESSAGE = 'Optimal solution view closed.';

function createClosedResponse(practiceAttemptId) {
  return {
    attemptId: practiceAttemptId,
    message: CLOSED_MESSAGE,
    pathStatus: 'closed',
    stateChanged: false
  };
}

function createTemporaryUnavailableResponse(practiceAttemptId) {
  return {
    attemptId: practiceAttemptId,
    attemptEligibilityUnchanged: true,
    interruptionRecoverable: true,
    message: TEMPORARY_UNAVAILABLE_MESSAGE,
    nextStep: 'retry_manually',
    pathStatus: 'temporary_unavailable',
    retryEligible: true,
    showPath: false
  };
}

function createUnavailableResponse(practiceAttemptId) {
  return {
    attemptId: practiceAttemptId,
    message: INVALID_OR_INCOMPLETE_MESSAGE,
    pathStatus: 'unavailable_invalid_or_incomplete',
    showPath: false
  };
}

function isTemporaryUnavailableError(error) {
  return (
    typeof error === 'object' &&
    error !== null &&
    error.status === 503 &&
    error.errorCode === 'nhl_validation_temporarily_unavailable'
  );
}

function selectQualifyingCandidate(evidence) {
  const qualifyingCandidates = Array.isArray(evidence?.qualifyingCandidates)
    ? evidence.qualifyingCandidates
    : [];

  return [...qualifyingCandidates].sort(sortEvidenceCandidates)[0] ?? null;
}

function toRelationshipContext(candidate) {
  return {
    overlapSeasonContext: candidate.supportingSeasonLabel ?? 'Unknown season',
    teamContext:
      getTeamDisplayNameById(candidate.supportingTeamId) ??
      candidate.supportingTeamId ??
      'Unknown team'
  };
}

/**
 * Create the UC-33 full-path review service.
 * @param {{
 *   clock: { now: () => Date },
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createFullConnectionPathService({
  clock,
  nhlValidationGateway,
  practiceRepository
}) {
  function resolveEdgeContext({ currentPlayerId, nextPlayerId }) {
    try {
      const evidence = nhlValidationGateway.findTeammateEvidence({
        currentPlayerId,
        submittedCanonicalPlayerId: nextPlayerId
      });
      const candidate = selectQualifyingCandidate(evidence);

      if (!candidate) {
        return {
          kind: 'unavailable'
        };
      }

      return {
        kind: 'available',
        value: toRelationshipContext(candidate)
      };
    } catch (error) {
      if (isTemporaryUnavailableError(error)) {
        return {
          kind: 'temporary'
        };
      }

      throw error;
    }
  }

  return {
    /**
     * Close one full-path review request without mutating attempt state.
     * @param {{ practiceAttemptId: string, sessionKey: string }} options
     */
    closeFullPathView({ practiceAttemptId, sessionKey }) {
      practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      return {
        body: createClosedResponse(practiceAttemptId),
        status: 200
      };
    },
    /**
     * Return one authoritative full-path review payload for a completed attempt.
     * @param {{ practiceAttemptId: string, sessionKey: string }} options
     */
    getFullPathView({ practiceAttemptId, sessionKey }) {
      const startedAtMs = clock.now().getTime();
      const attempt = practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      if (attempt.status !== PRACTICE_ATTEMPT_STATUS.COMPLETED || !attempt.completionResult) {
        return {
          body: createUnavailableResponse(practiceAttemptId),
          status: 409
        };
      }

      const optimalPathPlayerIds = nhlValidationGateway.findShortestPath({
        endPlayerId: attempt.endPlayerId,
        startPlayerId: attempt.startPlayerId
      });

      if (!Array.isArray(optimalPathPlayerIds) || optimalPathPlayerIds.length < 2) {
        return {
          body: createUnavailableResponse(practiceAttemptId),
          status: 409
        };
      }

      const edgeContexts = [];
      for (let index = 0; index < optimalPathPlayerIds.length - 1; index += 1) {
        const edgeContext = resolveEdgeContext({
          currentPlayerId: optimalPathPlayerIds[index],
          nextPlayerId: optimalPathPlayerIds[index + 1]
        });

        if (edgeContext.kind === 'temporary') {
          return {
            body: createTemporaryUnavailableResponse(practiceAttemptId),
            status: 503
          };
        }

        if (edgeContext.kind === 'unavailable') {
          return {
            body: createUnavailableResponse(practiceAttemptId),
            status: 409
          };
        }

        edgeContexts.push(edgeContext.value);
      }

      const fullPath = optimalPathPlayerIds.map((playerId, index) => {
        const player = nhlValidationGateway.getPlayerById(playerId);
        const relationshipContext = edgeContexts[index === 0 ? 0 : index - 1];

        return {
          displayName: player.displayName,
          overlapSeasonContext: relationshipContext.overlapSeasonContext,
          playerId,
          sequenceIndex: index,
          teamContext: relationshipContext.teamContext
        };
      });

      return {
        body: {
          attemptId: practiceAttemptId,
          displayLatencyMs: Math.max(clock.now().getTime() - startedAtMs, 0),
          endPlayer: nhlValidationGateway.getPlayerById(attempt.endPlayerId),
          fullPath,
          fullSequenceVisible: true,
          orderIndicatorMode: 'explicit_sequence_index',
          pathStatus: 'available',
          startPlayer: nhlValidationGateway.getPlayerById(attempt.startPlayerId)
        },
        status: 200
      };
    }
  };
}
