/* Purpose: Resolve UC-10 timeout losses once per turn using an idempotency key and authoritative server time. */
import { ApiError } from '../../api/error-handler.js';
import {
  createTimeoutIdempotencyKey,
  createTimeoutResult
} from './timeoutTypes.js';

/**
 * Create timeout-resolution orchestration.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   matchOutcomeProfileSyncService?: { applyCompletedMatchOutcome: (options: { match: Record<string, unknown>, resolvedAt: string, winnerParticipantId: string | null }) => unknown },
 *   timerService: ReturnType<import('../timer/timerService.js').createTimerService>
 * }} options
 */
export function createTimeoutResolutionService({
  clock,
  matchRuntimeService,
  matchOutcomeProfileSyncService = {
    applyCompletedMatchOutcome() {
      return {
        updatedParticipantCount: 0
      };
    }
  },
  timerService
}) {
  const timeoutResultByIdempotencyKey = new Map();
  const latestTimeoutKeyByMatchId = new Map();
  const timeoutKeyByMatchTurnScope = new Map();

  function toTurnScope(matchId, turnId) {
    return `${matchId}::${turnId}`;
  }

  function resolveTurnTimer({ matchId, turnId }) {
    const existing = timerService.getTimer({
      matchId,
      turnId
    });

    if (existing) {
      return existing;
    }

    return timerService.ensureTimer({
      matchId,
      turnId
    });
  }

  return {
    clearForMatch({ matchId }) {
      const scopePrefix = `${matchId}::`;
      const timeoutKeysToRemove = new Set();
      const latestKey = latestTimeoutKeyByMatchId.get(matchId);

      if (latestKey) {
        timeoutKeysToRemove.add(latestKey);
      }

      for (const [scope, timeoutKey] of timeoutKeyByMatchTurnScope.entries()) {
        if (!scope.startsWith(scopePrefix)) {
          continue;
        }

        timeoutKeysToRemove.add(timeoutKey);
        timeoutKeyByMatchTurnScope.delete(scope);
      }

      latestTimeoutKeyByMatchId.delete(matchId);

      for (const timeoutKey of timeoutKeysToRemove) {
        timeoutResultByIdempotencyKey.delete(timeoutKey);
      }

      return timeoutKeysToRemove.size;
    },
    createIdempotencyKey({ expiresAt, matchId, turnId }) {
      return createTimeoutIdempotencyKey({
        expiresAt,
        matchId,
        turnId
      });
    },
    getByIdempotencyKey(idempotencyKey) {
      return timeoutResultByIdempotencyKey.get(idempotencyKey) ?? null;
    },
    getForMatch({ matchId }) {
      const key = latestTimeoutKeyByMatchId.get(matchId);
      if (!key) {
        return null;
      }

      return timeoutResultByIdempotencyKey.get(key);
    },
    getForMatchTurn({ matchId, turnId }) {
      const key = timeoutKeyByMatchTurnScope.get(toTurnScope(matchId, turnId));
      if (!key) {
        return null;
      }

      return timeoutResultByIdempotencyKey.get(key);
    },
    resolveTimeout({ matchId, turnId }) {
      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        throw new ApiError({
          errorCode: 'match_not_found',
          message: `No active match exists for ${matchId}.`,
          status: 404
        });
      }

      const activeTurnId = turnId ?? match.turnId;
      const timerState = resolveTurnTimer({
        matchId,
        turnId: activeTurnId
      });
      const resolvedAt = clock.now().toISOString();

      if (!timerService.isExpired({
        expiresAt: timerState.expiresAt,
        serverTimestamp: resolvedAt
      })) {
        throw new ApiError({
          errorCode: 'timeout_not_expired',
          message: 'The authoritative turn timer has not expired yet.',
          status: 409
        });
      }

      const idempotencyKey = createTimeoutIdempotencyKey({
        expiresAt: timerState.expiresAt,
        matchId,
        turnId: activeTurnId
      });
      const existing = timeoutResultByIdempotencyKey.get(idempotencyKey);

      if (existing) {
        return {
          idempotencyKey,
          timeoutResult: existing,
          wasDuplicate: true
        };
      }

      if (match.turnId !== activeTurnId) {
        throw new ApiError({
          details: {
            expectedTurnId: match.turnId
          },
          errorCode: 'stale_match_turn',
          message: 'Timeout resolution turn is no longer current for this match.',
          status: 409
        });
      }

      const participantId = match.activeTurnParticipantId;
      const appliedOutcome = matchRuntimeService.applyTimeoutLoss({
        matchId,
        participantId,
        turnId: activeTurnId
      });

      const timeoutResult = createTimeoutResult({
        matchId,
        outcome: appliedOutcome.outcome,
        participantId,
        reason: 'timeout',
        resolvedAt,
        winnerParticipantId: appliedOutcome.winnerParticipantId
      });

      timeoutResultByIdempotencyKey.set(idempotencyKey, timeoutResult);
      latestTimeoutKeyByMatchId.set(matchId, idempotencyKey);
      timeoutKeyByMatchTurnScope.set(toTurnScope(matchId, activeTurnId), idempotencyKey);

      if (appliedOutcome.outcome === 'match_ended' && appliedOutcome.match) {
        matchOutcomeProfileSyncService.applyCompletedMatchOutcome({
          match: appliedOutcome.match,
          resolvedAt,
          winnerParticipantId: appliedOutcome.winnerParticipantId
        });
      }

      return {
        idempotencyKey,
        timeoutResult,
        wasDuplicate: false
      };
    }
  };
}
