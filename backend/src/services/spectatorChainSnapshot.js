/* Purpose: Build authoritative spectator-chain snapshots and on-demand evidence from runtime match state. */
import { ApiError } from '../api/error-handler.js';

function resolvePlayerName(playerRelationshipRepository, canonicalPlayerId) {
  if (typeof canonicalPlayerId !== 'string' || canonicalPlayerId.trim().length === 0) {
    return '';
  }

  const normalizedPlayerId = canonicalPlayerId.trim();
  const player = playerRelationshipRepository.findCanonicalPlayer(normalizedPlayerId);
  if (typeof player?.displayName === 'string' && player.displayName.trim().length > 0) {
    return player.displayName.trim();
  }

  return normalizedPlayerId;
}

function parseOrderIndex(chainEntryId) {
  if (typeof chainEntryId !== 'string') {
    return null;
  }

  const match = /^chain-entry-(\d+)$/u.exec(chainEntryId.trim());
  if (!match) {
    return null;
  }

  return Number(match[1]);
}

function createMatchNotFoundError(matchId) {
  return new ApiError({
    errorCode: 'match_not_found',
    message: `No active match exists for ${matchId}.`,
    status: 404
  });
}

function createEvidenceNotAvailableError() {
  return new ApiError({
    errorCode: 'spectator_chain_evidence_unavailable',
    message: 'Evidence is unavailable for this chain entry.',
    status: 403
  });
}

function createEntryNotFoundError(entryIndex) {
  return new ApiError({
    errorCode: 'spectator_chain_entry_not_found',
    message: `No chain entry exists for index ${entryIndex}.`,
    status: 404
  });
}

/**
 * Create spectator-chain snapshot and evidence readers.
 * @param {{
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerRelationshipRepository: ReturnType<import('../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   spectatorChainPolicy: ReturnType<import('./spectatorChainPolicy.js').createSpectatorChainPolicy>
 * }} options
 */
export function createSpectatorChainSnapshotService({
  matchRuntimeService,
  playerRelationshipRepository,
  spectatorChainPolicy
}) {
  function getMatch(matchId) {
    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw createMatchNotFoundError(matchId);
    }

    return match;
  }

  function listAcceptedSubmissions(matchId) {
    return matchRuntimeService
      .listSubmissions(matchId)
      .map((submission) => {
        const responseBody = submission?.response?.body ?? null;
        const orderIndex = parseOrderIndex(responseBody?.chainEntryId);
        if (
          submission?.outcome !== 'accepted' ||
          !responseBody ||
          responseBody.validationStatus !== 'accepted' ||
          !Number.isInteger(orderIndex)
        ) {
          return null;
        }

        return {
          canonicalPlayerId: responseBody.canonicalPlayerId,
          evidenceSummary: responseBody.evidenceSummary ?? null,
          entryIndex: orderIndex,
          submissionId: submission.submissionId,
          timestamp: submission.snapshotAfter?.capturedAt ?? submission.receivedAt ?? null
        };
      })
      .filter(Boolean)
      .sort((left, right) => left.entryIndex - right.entryIndex);
  }

  function buildEntries(matchId) {
    const match = getMatch(matchId);
    const acceptedSubmissionsByEntryIndex = new Map(
      listAcceptedSubmissions(matchId).map((submission) => [submission.entryIndex, submission])
    );

    return (match.chainPlayerIds ?? []).map((canonicalPlayerId, entryIndex) => {
      const acceptedSubmission = acceptedSubmissionsByEntryIndex.get(entryIndex) ?? null;
      const entry = {
        entryIndex,
        playerName: resolvePlayerName(playerRelationshipRepository, canonicalPlayerId)
      };

      if (
        typeof acceptedSubmission?.timestamp === 'string' &&
        acceptedSubmission.timestamp.trim().length > 0
      ) {
        entry.createdAt = acceptedSubmission.timestamp;
      }

      return entry;
    });
  }

  return {
    buildEntries,
    getEvidence({ entryIndex, matchId }) {
      const match = getMatch(matchId);
      const visibility = spectatorChainPolicy.resolveVisibility({
        match
      });

      if (visibility.visibilityStatus !== 'available') {
        throw createEvidenceNotAvailableError();
      }

      if (!Number.isInteger(entryIndex) || entryIndex < 0) {
        throw createEntryNotFoundError(entryIndex);
      }

      if (entryIndex === 0) {
        throw createEvidenceNotAvailableError();
      }

      const acceptedSubmission = listAcceptedSubmissions(matchId).find(
        (submission) => submission.entryIndex === entryIndex
      );
      if (!acceptedSubmission) {
        throw createEntryNotFoundError(entryIndex);
      }

      if (!acceptedSubmission.evidenceSummary) {
        throw createEvidenceNotAvailableError();
      }

      return {
        entryIndex,
        season: acceptedSubmission.evidenceSummary.seasonLabel ?? '',
        teamName:
          acceptedSubmission.evidenceSummary.teamDisplayName ??
          acceptedSubmission.evidenceSummary.teamId ??
          ''
      };
    },
    getSnapshot({ matchId }) {
      const match = getMatch(matchId);
      const visibility = spectatorChainPolicy.resolveVisibility({
        match
      });
      const entries = visibility.visibilityStatus === 'available' ? buildEntries(matchId) : [];
      const lastEntry = entries.at(-1) ?? null;

      return {
        ...(entries.length > 0
          ? {
              entries,
              lastEntryIndex: lastEntry.entryIndex
            }
          : {}),
        ...(lastEntry?.createdAt
          ? {
              lastUpdatedAt: lastEntry.createdAt
            }
          : {}),
        ...(visibility.message
          ? {
              message: visibility.message
            }
          : {}),
        matchId,
        snapshotVersion: Math.max((match.chainPlayerIds ?? []).length - 1, 0),
        visibilityStatus: visibility.visibilityStatus
      };
    },
    listAcceptedSubmissions
  };
}

