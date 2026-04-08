/* Purpose: Track match-wide used-player reservations for UC-45 duplicate prevention. */

function cloneValue(value) {
  return structuredClone(value);
}

function normalizeCanonicalId(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function ensureMapEntry(map, key, factory) {
  if (!map.has(key)) {
    map.set(key, factory());
  }
  return map.get(key);
}

/**
 * Create the used-player reservation store.
 * @param {{
 *   clock: { now: () => Date },
 *   conflictPrecedencePolicy: ReturnType<import('./conflictPrecedencePolicy.js').createConflictPrecedencePolicy>,
 *   conflictResolutionStore: ReturnType<import('./conflictResolutionStore.js').createConflictResolutionStore>,
 *   testControls?: {
 *     usedPlayerRecordUnavailableRemaining?: number
 *   }
 * }} options
 */
export function createUsedPlayerReservationStore({
  clock,
  conflictPrecedencePolicy,
  conflictResolutionStore,
  testControls = {}
}) {
  const reservationsByMatchId = new Map();
  const pendingBySubmissionId = new Map();

  function readMatchReservations(matchId) {
    return ensureMapEntry(reservationsByMatchId, matchId, () => new Map());
  }

  function markUnavailableIfNeeded() {
    if (Number(testControls.usedPlayerRecordUnavailableRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.usedPlayerRecordUnavailableRemaining -= 1;
    return true;
  }

  function isCurrentlyAvailable() {
    return Number(testControls.usedPlayerRecordUnavailableRemaining ?? 0) <= 0;
  }

  return {
    consumeUnavailability() {
      return markUnavailableIfNeeded();
    },
    isAvailable() {
      return isCurrentlyAvailable();
    },
    listReservations(matchId) {
      return [...readMatchReservations(matchId).values()].map(cloneValue);
    },
    clearMatchReservations({ matchId }) {
      const normalizedMatchId = typeof matchId === 'string' ? matchId.trim() : '';
      if (!normalizedMatchId) {
        return 0;
      }

      const reservations = reservationsByMatchId.get(normalizedMatchId);
      if (!reservations) {
        return 0;
      }

      const submissionIds = new Set(
        [...reservations.values()].map((reservation) => reservation.reservedBySubmissionId)
      );
      for (const submissionId of pendingBySubmissionId.keys()) {
        if (submissionIds.has(submissionId)) {
          pendingBySubmissionId.delete(submissionId);
        }
      }

      reservationsByMatchId.delete(normalizedMatchId);
      return reservations.size;
    },
    seedFromChain({ matchId, chainPlayerIds = [] }) {
      const reservations = readMatchReservations(matchId);
      chainPlayerIds.forEach((playerId, index) => {
        const canonicalPlayerId = normalizeCanonicalId(playerId);
        if (!canonicalPlayerId || reservations.has(canonicalPlayerId)) {
          return;
        }

        reservations.set(canonicalPlayerId, {
          canonicalPlayerId,
          matchId,
          reservedByParticipantId: 'system_seed',
          reservedBySubmissionId: `seed-${index}`,
          serverAcceptedAt: clock.now().toISOString(),
          status: 'confirmed'
        });
      });
    },
    getReservation({ matchId, canonicalPlayerId }) {
      const normalized = normalizeCanonicalId(canonicalPlayerId);
      if (!normalized) {
        return null;
      }
      return cloneValue(readMatchReservations(matchId).get(normalized) ?? null);
    },
    beginReservation({
      canonicalPlayerId,
      matchId,
      participantId,
      serverAcceptedAt,
      submissionId
    }) {
      if (markUnavailableIfNeeded()) {
        return {
          status: 'unavailable',
          conflict: null,
          reservation: null
        };
      }
      const normalized = normalizeCanonicalId(canonicalPlayerId);
      if (!normalized) {
        return {
          status: 'invalid',
          reservation: null
        };
      }

      const reservations = readMatchReservations(matchId);
      const existing = reservations.get(normalized) ?? null;
      const contender = {
        canonicalPlayerId: normalized,
        matchId,
        reservedByParticipantId: participantId,
        reservedBySubmissionId: submissionId,
        serverAcceptedAt,
        status: 'pending'
      };

      if (existing) {
        const resolution = conflictPrecedencePolicy.selectWinner(existing, contender);
        conflictResolutionStore.record({
          canonicalPlayerId: normalized,
          contendingSubmissionIds: [existing.reservedBySubmissionId, submissionId],
          matchId,
          resolvedAt: clock.now().toISOString(),
          tieBreakApplied: resolution.tieBreakApplied,
          winner: {
            submissionId: resolution.winner.reservedBySubmissionId,
            serverAcceptedAt: resolution.winner.serverAcceptedAt
          }
        });

        return {
          status: 'duplicate',
          conflict: {
            tieBreakApplied: resolution.tieBreakApplied,
            wonBySubmissionId: resolution.winner.reservedBySubmissionId
          },
          reservation: cloneValue(existing)
        };
      }

      reservations.set(normalized, contender);
      pendingBySubmissionId.set(submissionId, {
        canonicalPlayerId: normalized,
        matchId
      });

      return {
        status: 'pending',
        conflict: null,
        reservation: cloneValue(contender)
      };
    },
    confirmReservation({ submissionId }) {
      const pending = pendingBySubmissionId.get(submissionId);
      if (!pending) {
        return null;
      }

      const reservations = readMatchReservations(pending.matchId);
      const reservation = reservations.get(pending.canonicalPlayerId);
      if (!reservation || reservation.reservedBySubmissionId !== submissionId) {
        return null;
      }

      reservation.status = 'confirmed';
      pendingBySubmissionId.delete(submissionId);
      return cloneValue(reservation);
    },
    releaseReservation({ submissionId }) {
      const pending = pendingBySubmissionId.get(submissionId);
      if (!pending) {
        return false;
      }

      const reservations = readMatchReservations(pending.matchId);
      const reservation = reservations.get(pending.canonicalPlayerId);
      if (reservation?.reservedBySubmissionId === submissionId && reservation.status === 'pending') {
        reservations.delete(pending.canonicalPlayerId);
      }
      pendingBySubmissionId.delete(submissionId);
      return true;
    }
  };
}
