/* Purpose: Serve backend-authoritative competitive-leaderboard results with retry and stale-suppression semantics for UC-29. */
import {
  COMPETITIVE_LEADERBOARD_MESSAGE_KEYS,
  COMPETITIVE_LEADERBOARD_RANKING_POLICY,
  createCompetitiveLeaderboardEntry,
  createFallbackViewDescriptor,
  createOwnRankContext,
  sanitizeCompetitiveLeaderboardMetadata
} from '../../models/leaderboards/competitiveLeaderboard.js';

/**
 * Build a stable key for request-order tracking by viewer identity.
 * @param {{ playerType: 'registered_user' | 'guest_user' | 'admin', accountId?: string, guestSessionId?: string }} sessionContext
 */
function toViewerKey(sessionContext) {
  if (sessionContext.playerType === 'guest_user') {
    return `guest:${sessionContext.guestSessionId}`;
  }

  return `account:${sessionContext.accountId}`;
}

/**
 * Create one competitive-leaderboard service.
 * @param {{
 *   clock: { now: () => Date },
 *   operationalEventModel: {
 *     create: (event: {
 *       eventType: string,
 *       metadata: Record<string, unknown>,
 *       occurredAt: string,
 *       requestId: string,
 *       viewQualifier: string | null,
 *       viewScope: 'global' | 'regional' | 'seasonal'
 *     }) => Record<string, unknown>,
 *     list: () => Array<Record<string, unknown>>
 *   },
 *   repository: ReturnType<import('../../repositories/leaderboards/competitiveLeaderboardRepository.js').createCompetitiveLeaderboardRepository>
 * }} options
 */
export function createCompetitiveLeaderboardService({
  clock,
  operationalEventModel,
  repository
}) {
  const latestRequestSequenceByViewer = new Map();
  const retrySequenceByViewerAndView = new Map();

  function recordOperationalEvent({
    eventType,
    metadata = {},
    requestId,
    viewQualifier,
    viewScope
  }) {
    return operationalEventModel.create({
      eventType,
      metadata: sanitizeCompetitiveLeaderboardMetadata(metadata),
      occurredAt: clock.now().toISOString(),
      requestId,
      viewQualifier,
      viewScope
    });
  }

  return {
    listOperationalEvents() {
      return operationalEventModel.list();
    },
    async getLeaderboardResult({ requestId, sessionContext, source, view }) {
      const viewerKey = toViewerKey(sessionContext);
      const previousSequence = latestRequestSequenceByViewer.get(viewerKey) ?? 0;
      const requestSequence = previousSequence + 1;
      latestRequestSequenceByViewer.set(viewerKey, requestSequence);

      const retryKey = `${viewerKey}:${view.scope}:${view.qualifier ?? 'none'}`;
      const shouldIncludeOwnRank =
        sessionContext.playerType === 'registered_user' || sessionContext.playerType === 'admin';

      try {
        const repositoryResult = await repository.fetchLeaderboardView({
          qualifier: view.qualifier,
          scope: view.scope,
          viewerAccountId: shouldIncludeOwnRank ? sessionContext.accountId : null
        });

        if (latestRequestSequenceByViewer.get(viewerKey) !== requestSequence) {
          recordOperationalEvent({
            eventType: 'stale_result_suppressed',
            metadata: {
              requestSequence,
              source
            },
            requestId,
            viewQualifier: view.qualifier,
            viewScope: view.scope
          });

          return {
            generatedAt: clock.now().toISOString(),
            scope: view.scope,
            stateMessageKey: COMPETITIVE_LEADERBOARD_MESSAGE_KEYS.TEMPORARILY_UNAVAILABLE,
            status: 'stale_suppressed'
          };
        }

        retrySequenceByViewerAndView.delete(retryKey);

        const visibleEntries = repositoryResult.visibleEntries.map((entry) =>
          createCompetitiveLeaderboardEntry({
            currentElo: entry.eloRating,
            isRequestingPlayer:
              shouldIncludeOwnRank &&
              typeof sessionContext.accountId === 'string' &&
              entry.accountId === sessionContext.accountId &&
              entry.rankPosition <= repositoryResult.visibleEntries.length,
            lossCount: entry.lossCount,
            playerId: entry.accountId,
            playerName: entry.playerName,
            rankPosition: entry.rankPosition,
            winCount: entry.winCount
          })
        );

        const ownRankContext = shouldIncludeOwnRank
          ? repositoryResult.viewerRankPosition === null
            ? createOwnRankContext({
                contextState: 'unranked'
              })
            : repositoryResult.viewerRankPosition <= repositoryResult.visibleEntries.length
              ? createOwnRankContext({
                  contextState: 'highlighted_in_view',
                  rankPosition: repositoryResult.viewerRankPosition
                })
              : createOwnRankContext({
                  contextState: 'separate_rank_summary',
                  rankPosition: repositoryResult.viewerRankPosition
                })
          : null;

        if (visibleEntries.length === 0) {
          return {
            availableFallbackViews: repositoryResult.availableFallbackViews.map((descriptor) =>
              createFallbackViewDescriptor(descriptor)
            ),
            emptyStateVisible: true,
            entries: [],
            generatedAt: clock.now().toISOString(),
            ownRankContext,
            panelState: 'empty',
            qualifier: view.qualifier,
            rankingPolicy: COMPETITIVE_LEADERBOARD_RANKING_POLICY,
            scope: view.scope,
            stateMessageKey: COMPETITIVE_LEADERBOARD_MESSAGE_KEYS.EMPTY,
            status: 'empty',
            temporaryNoticeVisible: false
          };
        }

        return {
          emptyStateVisible: false,
          entries: visibleEntries,
          generatedAt: clock.now().toISOString(),
          ownRankContext,
          panelState: 'loaded',
          qualifier: view.qualifier,
          rankingPolicy: COMPETITIVE_LEADERBOARD_RANKING_POLICY,
          scope: view.scope,
          stateMessageKey: COMPETITIVE_LEADERBOARD_MESSAGE_KEYS.LOADED,
          status: 'loaded',
          temporaryNoticeVisible: false
        };
      } catch (error) {
        if (error?.code !== 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE') {
          throw error;
        }

        const retrySequence = (retrySequenceByViewerAndView.get(retryKey) ?? 0) + 1;
        retrySequenceByViewerAndView.set(retryKey, retrySequence);

        recordOperationalEvent({
          eventType: 'leaderboard_retrieval_temporarily_unavailable',
          metadata: {
            reason: error.reason ?? 'storage_unavailable',
            retrySequence,
            source
          },
          requestId,
          viewQualifier: view.qualifier,
          viewScope: view.scope
        });

        if (shouldIncludeOwnRank) {
          recordOperationalEvent({
            eventType: 'own_rank_context_unavailable',
            metadata: {
              reason: error.reason ?? 'storage_unavailable'
            },
            requestId,
            viewQualifier: view.qualifier,
            viewScope: view.scope
          });
        }

        return {
          autoRetryScheduled: true,
          generatedAt: clock.now().toISOString(),
          manualRetryAvailable: true,
          message:
            'Competitive leaderboard is temporarily unavailable. We will retry automatically.',
          messageCode: COMPETITIVE_LEADERBOARD_MESSAGE_KEYS.TEMPORARILY_UNAVAILABLE,
          nextAutoRetrySeconds: retrySequence === 1 ? 5 : 15,
          panelState: 'temporary_unavailable',
          qualifier: view.qualifier,
          retryable: true,
          scope: view.scope,
          stateMessageKey: COMPETITIVE_LEADERBOARD_MESSAGE_KEYS.TEMPORARILY_UNAVAILABLE,
          status: 'temporary_unavailable'
        };
      }
    }
  };
}
