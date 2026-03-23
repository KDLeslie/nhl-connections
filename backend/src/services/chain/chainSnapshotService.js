/* Purpose: Build authoritative chain snapshots for read-only chain-history views and resync. */

import { ApiError } from '../../api/error-handler.js';
import { createChainStateDto } from './chainTypes.js';

function parseOrderIndexFromEntryId(chainEntryId) {
  if (typeof chainEntryId !== 'string') {
    return null;
  }

  const matched = /^chain-entry-(\d+)$/u.exec(chainEntryId.trim());
  if (!matched) {
    return null;
  }

  return Number(matched[1]);
}

function toDisplayName(playerRelationshipRepository, playerId) {
  const playerRecord = playerRelationshipRepository.findCanonicalPlayer(playerId);

  if (typeof playerRecord?.displayName === 'string' && playerRecord.displayName.trim().length > 0) {
    return playerRecord.displayName.trim();
  }

  return playerId;
}

function toValidationDetail(connectionMetadata) {
  const metadata = connectionMetadata?.primaryMetadata;
  if (!metadata || typeof metadata !== 'object') {
    return null;
  }

  const teamName =
    typeof metadata.teamDisplayName === 'string' && metadata.teamDisplayName.trim().length > 0
      ? metadata.teamDisplayName.trim()
      : null;
  const seasonRange =
    typeof metadata.seasonLabel === 'string' && metadata.seasonLabel.trim().length > 0
      ? metadata.seasonLabel.trim()
      : null;
  const gameType =
    metadata.gameType === 'playoff' || metadata.gameType === 'regular_season'
      ? metadata.gameType
      : null;

  if (!teamName && !seasonRange && !gameType) {
    return null;
  }

  return {
    gameType,
    seasonRange,
    source: 'connection_metadata',
    teamName
  };
}

function getAcceptedSubmissions(match) {
  return Object.values(match.submissions ?? {}).filter((submission) => submission?.outcome === 'accepted');
}

/**
 * Create authoritative chain snapshots for API and realtime projection flows.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createChainSnapshotService({
  clock,
  matchRuntimeService,
  playerRelationshipRepository
}) {
  return {
    getSnapshot({ actor = null, matchId, participantId = null }) {
      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        throw new ApiError({
          errorCode: 'chain_snapshot_not_found',
          message: 'No authoritative chain exists for this match.',
          status: 404
        });
      }

      if (actor && participantId) {
        matchRuntimeService.authorizeParticipantActor({
          actor,
          matchId,
          participantId
        });
      }

      const acceptedSubmissions = getAcceptedSubmissions(match);
      const metadataByOrderIndex = new Map();

      for (const submission of acceptedSubmissions) {
        const responseBody = submission.response?.body ?? {};
        const acceptedPlayerId =
          typeof responseBody.canonicalPlayerId === 'string' ? responseBody.canonicalPlayerId : null;
        const resolvedOrderIndex =
          parseOrderIndexFromEntryId(responseBody.chainEntryId) ??
          (acceptedPlayerId ? match.chainPlayerIds.indexOf(acceptedPlayerId) : -1);

        if (!Number.isInteger(resolvedOrderIndex) || resolvedOrderIndex <= 0) {
          continue;
        }

        const validationDetail = toValidationDetail(responseBody.connectionMetadata);
        const submittedAt =
          typeof submission.receivedAt === 'string' && submission.receivedAt.trim().length > 0
            ? submission.receivedAt
            : match.createdAt;

        metadataByOrderIndex.set(resolvedOrderIndex, {
          entryId:
            typeof responseBody.chainEntryId === 'string' && responseBody.chainEntryId.trim().length > 0
              ? responseBody.chainEntryId.trim()
              : `chain-entry-${resolvedOrderIndex}`,
          submittedAt,
          submittedByParticipantId:
            typeof submission.participantId === 'string' && submission.participantId.trim().length > 0
              ? submission.participantId
              : null,
          validationDetail,
          validationDetailId: validationDetail ? submission.submissionId : null
        });
      }

      const createdAt =
        typeof match.createdAt === 'string' && match.createdAt.trim().length > 0
          ? match.createdAt
          : clock.now().toISOString();
      const entries = (match.chainPlayerIds ?? []).map((playerId, orderIndex) => {
        const metadata = metadataByOrderIndex.get(orderIndex);

        return {
          displayName: toDisplayName(playerRelationshipRepository, playerId),
          entryId: metadata?.entryId ?? `chain-entry-${orderIndex}`,
          orderIndex,
          playerId,
          submittedAt: metadata?.submittedAt ?? createdAt,
          submittedByParticipantId: metadata?.submittedByParticipantId ?? null,
          validationDetail: metadata?.validationDetail ?? null,
          validationDetailId: metadata?.validationDetailId ?? null
        };
      });

      const sortedAcceptedTimestamps = acceptedSubmissions
        .map((submission) => submission.receivedAt)
        .filter((timestamp) => typeof timestamp === 'string' && timestamp.trim().length > 0)
        .sort();

      return createChainStateDto({
        entries,
        lastUpdatedAt: sortedAcceptedTimestamps.at(-1) ?? createdAt,
        matchId,
        version: Number.isInteger(match.turnSequence) ? match.turnSequence : entries.length
      });
    }
  };
}
