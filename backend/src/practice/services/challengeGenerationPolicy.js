/* Purpose: Generate solvable single-player practice challenges with bounded retries and timeout handling. */
import { randomUUID } from 'node:crypto';
import { PRACTICE_START_FAILURE_STATUS } from '../types.js';

export const PRACTICE_AUTOMATIC_ATTEMPTS = 3;
export const PRACTICE_STARTUP_TIMEOUT_MS = 15_000;

function clone(value) {
  return structuredClone(value);
}

function chooseRandomItem(items, random) {
  return items[Math.floor(random() * items.length)];
}

function isEligibleDemoAccount({ accountId, demoPlayerSelection }) {
  if (
    !demoPlayerSelection ||
    demoPlayerSelection.enabled !== true ||
    typeof accountId !== 'string' ||
    accountId.trim().length === 0
  ) {
    return false;
  }

  if (typeof demoPlayerSelection.isEligibleAccountId === 'function') {
    return demoPlayerSelection.isEligibleAccountId(accountId.trim());
  }

  const eligibleAccountIds = demoPlayerSelection.eligibleAccountIds;
  if (eligibleAccountIds instanceof Set) {
    return eligibleAccountIds.has(accountId.trim());
  }

  if (Array.isArray(eligibleAccountIds)) {
    return eligibleAccountIds.includes(accountId.trim());
  }

  return false;
}

function buildDemoChallenge({ accountId, clock, demoPlayerSelection, nhlValidationGateway }) {
  if (!isEligibleDemoAccount({ accountId, demoPlayerSelection })) {
    return null;
  }

  const startPlayerId = demoPlayerSelection.practiceStartPlayerId;
  const endPlayerId = demoPlayerSelection.practiceEndPlayerId;
  if (
    typeof startPlayerId !== 'string' ||
    typeof endPlayerId !== 'string' ||
    startPlayerId.trim().length === 0 ||
    endPlayerId.trim().length === 0
  ) {
    return null;
  }

  const normalizedStartPlayerId = startPlayerId.trim();
  const normalizedEndPlayerId = endPlayerId.trim();
  if (normalizedStartPlayerId === normalizedEndPlayerId) {
    return null;
  }

  const startPlayer = nhlValidationGateway.getPlayerById(normalizedStartPlayerId);
  const endPlayer = nhlValidationGateway.getPlayerById(normalizedEndPlayerId);
  if (!startPlayer || !endPlayer) {
    return null;
  }

  const shortestPathLength = nhlValidationGateway.findShortestPathLength({
    endPlayerId: normalizedEndPlayerId,
    startPlayerId: normalizedStartPlayerId
  });
  if (!Number.isInteger(shortestPathLength) || shortestPathLength <= 0) {
    return null;
  }

  return {
    challengeId: `challenge_${randomUUID()}`,
    endPlayerId: normalizedEndPlayerId,
    generatedAt: clock.now().toISOString(),
    shortestPathLength,
    startPlayerId: normalizedStartPlayerId
  };
}

/**
 * Create the UC-30 challenge-generation policy service.
 * @param {{
 *   clock: { now: () => Date },
 *   demoPlayerSelection?: {
 *     enabled: boolean,
 *     eligibleAccountIds?: Set<string> | string[],
 *     isEligibleAccountId?: (accountId: string) => boolean,
 *     practiceEndPlayerId?: string,
 *     practiceStartPlayerId?: string
 *   },
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   random?: () => number
 * }} options
 */
export function createChallengeGenerationPolicy({
  clock,
  demoPlayerSelection = null,
  nhlValidationGateway,
  random = Math.random
}) {
  const generationLogs = [];
  const queuedOutcomes = [];

  function recordGenerationAttempt({
    attemptIndex,
    completedAt,
    durationMs,
    result,
    startedAt
  }) {
    const nextEntry = {
      attemptId: `generation-attempt-${attemptIndex}-${randomUUID()}`,
      attemptIndex,
      completedAt,
      durationMs,
      result,
      startedAt
    };
    generationLogs.push(nextEntry);
    return clone(nextEntry);
  }

  function buildConnectedComponents(playerIds) {
    const allowedPlayerIds = new Set(playerIds);
    const remaining = new Set(playerIds);
    const components = [];

    while (remaining.size > 0) {
      const [rootPlayerId] = remaining;
      const component = [];
      const queue = [rootPlayerId];
      let queueReadIndex = 0;
      remaining.delete(rootPlayerId);

      while (queueReadIndex < queue.length) {
        const currentPlayerId = queue[queueReadIndex];
        queueReadIndex += 1;

        component.push(currentPlayerId);
        for (const nextPlayerId of nhlValidationGateway.listTeammateIdsForPlayer(currentPlayerId)) {
          if (!remaining.has(nextPlayerId) || !allowedPlayerIds.has(nextPlayerId)) {
            continue;
          }

          remaining.delete(nextPlayerId);
          queue.push(nextPlayerId);
        }
      }

      if (component.length > 1) {
        components.push(component);
      }
    }

    return components;
  }

  function drawRandomChallenge() {
    const playerIds = nhlValidationGateway.listChallengePlayerIds();
    if (playerIds.length < 2) {
      return null;
    }

    const components = buildConnectedComponents(playerIds);
    if (components.length === 0) {
      return null;
    }

    const component = chooseRandomItem(components, random);
    const startPlayerId = chooseRandomItem(component, random);
    let endPlayerId = startPlayerId;
    while (endPlayerId === startPlayerId) {
      endPlayerId = chooseRandomItem(component, random);
    }

    const shortestPathLength = nhlValidationGateway.findShortestPathLength({
      endPlayerId,
      startPlayerId
    });
    if (!Number.isInteger(shortestPathLength) || shortestPathLength <= 0) {
      return null;
    }

    return {
      challengeId: `challenge_${randomUUID()}`,
      endPlayerId,
      generatedAt: clock.now().toISOString(),
      shortestPathLength,
      startPlayerId
    };
  }

  return {
    clearGenerationLogs() {
      generationLogs.length = 0;
    },
    clearQueuedOutcomes() {
      queuedOutcomes.length = 0;
    },
    listGenerationLogs() {
      return generationLogs.map((entry) => clone(entry));
    },
    /**
     * Queue deterministic test outcomes for the next startup requests.
     * @param {{
     *   durationMs?: number,
     *   endPlayerId?: string,
     *   shortestPathLength?: number,
     *   startPlayerId?: string,
     *   type: 'failed_data' | 'success' | 'timeout'
     * }} outcome
     */
    queueOutcome(outcome) {
      queuedOutcomes.push({
        ...outcome
      });
    },
    /**
     * Generate one practice challenge or return the documented failure state.
     */
    generateChallenge({ accountId } = {}) {
      const demoChallenge = buildDemoChallenge({
        accountId,
        clock,
        demoPlayerSelection,
        nhlValidationGateway
      });

      for (let attemptIndex = 1; attemptIndex <= PRACTICE_AUTOMATIC_ATTEMPTS; attemptIndex += 1) {
        const startedAt = clock.now().toISOString();
        const queuedOutcome = queuedOutcomes.shift() ?? null;

        if (queuedOutcome?.type === 'timeout') {
          const durationMs = queuedOutcome.durationMs ?? PRACTICE_STARTUP_TIMEOUT_MS;
          const completedAt = new Date(Date.parse(startedAt) + durationMs).toISOString();
          recordGenerationAttempt({
            attemptIndex,
            completedAt,
            durationMs,
            result: 'failed_timeout',
            startedAt
          });

          return {
            automaticAttempts: attemptIndex,
            kind: 'timeout',
            message: 'Challenge generation timed out. Please try again.',
            status: PRACTICE_START_FAILURE_STATUS.GENERATION_TIMEOUT,
            timeoutMs: PRACTICE_STARTUP_TIMEOUT_MS
          };
        }

        if (queuedOutcome?.type === 'failed_data') {
          const durationMs = queuedOutcome.durationMs ?? 0;
          const completedAt = new Date(Date.parse(startedAt) + durationMs).toISOString();
          recordGenerationAttempt({
            attemptIndex,
            completedAt,
            durationMs,
            result: 'failed_data',
            startedAt
          });
          continue;
        }

        const challenge =
          queuedOutcome?.type === 'success'
            ? {
                challengeId: `challenge_${randomUUID()}`,
                endPlayerId: queuedOutcome.endPlayerId,
                generatedAt: clock.now().toISOString(),
                shortestPathLength:
                  queuedOutcome.shortestPathLength ??
                  nhlValidationGateway.findShortestPathLength({
                    endPlayerId: queuedOutcome.endPlayerId,
                    startPlayerId: queuedOutcome.startPlayerId
                  }),
                startPlayerId: queuedOutcome.startPlayerId
              }
            : demoChallenge ?? drawRandomChallenge();

        if (
          !challenge ||
          typeof challenge.startPlayerId !== 'string' ||
          typeof challenge.endPlayerId !== 'string' ||
          !Number.isInteger(challenge.shortestPathLength) ||
          challenge.shortestPathLength <= 0
        ) {
          recordGenerationAttempt({
            attemptIndex,
            completedAt: startedAt,
            durationMs: 0,
            result: 'failed_data',
            startedAt
          });
          continue;
        }

        recordGenerationAttempt({
          attemptIndex,
          completedAt: startedAt,
          durationMs: queuedOutcome?.durationMs ?? 0,
          result: 'success',
          startedAt
        });

        return {
          automaticAttempts: attemptIndex,
          challenge,
          kind: 'success'
        };
      }

      return {
        automaticAttempts: PRACTICE_AUTOMATIC_ATTEMPTS,
        kind: 'failed',
        message: 'A playable challenge could not be generated. Please try again.',
        status: PRACTICE_START_FAILURE_STATUS.GENERATION_FAILED
      };
    }
  };
}
