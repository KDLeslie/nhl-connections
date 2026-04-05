/* c8 ignore file */
/* Purpose: Persist UC-26 match rating processing records and apply rating updates. */
import { randomUUID } from 'node:crypto';

function cloneValue(value) {
  return structuredClone(value);
}

function createStorageUnavailableError(message = 'Match rating storage is temporarily unavailable.') {
  const error = new Error(message);
  error.code = 'MATCH_RATING_STORAGE_UNAVAILABLE';
  return error;
}

function readFailureCount(mapLike, key) {
  if (!mapLike) {
    return 0;
  }

  if (mapLike instanceof Map) {
    const current = mapLike.get(key);
    if (current == null) {
      return 0;
    }
    return Number(current);
  }

  if (Array.isArray(mapLike)) {
    const entry = mapLike.find((item) => item?.key === key);
    return Number(entry?.value ?? 0);
  }

  if (typeof mapLike === 'object') {
    return Number(mapLike[key] ?? 0);
  }

  return 0;
}

function decrementFailureCount(mapLike, key) {
  if (!mapLike) {
    return;
  }

  if (mapLike instanceof Map) {
    mapLike.set(key, readFailureCount(mapLike, key) - 1);
    return;
  }

  if (Array.isArray(mapLike)) {
    const entry = mapLike.find((item) => item?.key === key);
    if (entry) {
      const current = entry.value;
      if (current == null) {
        entry.value = -1;
      } else {
        entry.value = Number(current) - 1;
      }
    }
    return;
  }

  if (typeof mapLike === 'object') {
    const current = mapLike[key];
    if (current == null) {
      mapLike[key] = -1;
    } else {
      mapLike[key] = Number(current) - 1;
    }
  }
}

/**
 * Create the match rating repository.
 * @param {{
 *   clock: { now: () => Date },
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   testControls?: {
 *     matchRatingPersistenceFailuresRemainingByAccountId?: Record<string, number> | Map<string, number> | Array<{ key: string, value: number }>
 *   }
 * }} options
 */
export function createMatchRatingRepository({
  clock,
  playerCompetitiveProfileModel,
  testControls = {}
}) {
  const processingRequestsById = new Map();
  const processingRequestIdByMatchId = new Map();
  const participantStatesByRequestId = new Map();
  const ratingComputationsByRequestId = new Map();
  const persistenceAttemptsByComputationId = new Map();
  const reconciliationItemsByRequestId = new Map();
  const reconciliationItemsById = new Map();
  const outcomesByMatchAndAccount = new Map();
  const appliedUpdatesByMatchAndAccount = new Map();
  const participantAccountsByRequestId = new Map();

  function processingKey(matchId) {
    return String(matchId);
  }

  function outcomeKey(matchId, accountId) {
    return `${matchId}::${accountId}`;
  }

  function consumePersistenceFailure(accountId) {
    const remaining = readFailureCount(
      testControls.matchRatingPersistenceFailuresRemainingByAccountId,
      accountId
    );
    if (remaining > 0) {
      decrementFailureCount(
        testControls.matchRatingPersistenceFailuresRemainingByAccountId,
        accountId
      );
      throw createStorageUnavailableError('Match rating persistence failed.');
    }
  }

  return {
    createProcessingRequest(record) {
      if (processingRequestsById.has(record.processingRequestId)) {
        return cloneValue(processingRequestsById.get(record.processingRequestId));
      }

      const matchKey = processingKey(record.matchId);
      if (processingRequestIdByMatchId.has(matchKey)) {
        return cloneValue(processingRequestsById.get(processingRequestIdByMatchId.get(matchKey)));
      }

      processingRequestsById.set(record.processingRequestId, cloneValue(record));
      processingRequestIdByMatchId.set(matchKey, record.processingRequestId);
      return cloneValue(record);
    },
    findProcessingRequestByMatchId(matchId) {
      const requestId = processingRequestIdByMatchId.get(processingKey(matchId));
      return requestId ? cloneValue(processingRequestsById.get(requestId)) : null;
    },
    getProcessingRequest(processingRequestId) {
      if (!processingRequestsById.has(processingRequestId)) {
        return null;
      }
      return cloneValue(processingRequestsById.get(processingRequestId));
    },
    updateProcessingRequest(processingRequestId, updater) {
      if (!processingRequestsById.has(processingRequestId)) {
        return null;
      }

      const nextValue = updater(cloneValue(processingRequestsById.get(processingRequestId)));
      processingRequestsById.set(processingRequestId, cloneValue(nextValue));
      return cloneValue(nextValue);
    },
    listProcessingRequests() {
      return [...processingRequestsById.values()].map(cloneValue);
    },
    saveParticipantAccounts(processingRequestId, participantAccountIds) {
      const uniqueAccounts = [...new Set(participantAccountIds.map((entry) => String(entry)))]
        .filter((entry) => entry);
      participantAccountsByRequestId.set(processingRequestId, uniqueAccounts);
      return [...uniqueAccounts];
    },
    listParticipantAccounts(processingRequestId) {
      const list = participantAccountsByRequestId.get(processingRequestId);
      if (!list) {
        return [];
      }
      return [...list];
    },
    saveParticipantRatingState(state) {
      const list = participantStatesByRequestId.get(state.processingRequestId) ?? [];
      list.push(cloneValue(state));
      participantStatesByRequestId.set(state.processingRequestId, list);
      return cloneValue(state);
    },
    listParticipantRatingStates(processingRequestId) {
      const list = participantStatesByRequestId.get(processingRequestId);
      if (!list) {
        return [];
      }
      return list.map(cloneValue);
    },
    saveRatingDeltaComputation(computation) {
      const list = ratingComputationsByRequestId.get(computation.processingRequestId) ?? [];
      list.push(cloneValue(computation));
      ratingComputationsByRequestId.set(computation.processingRequestId, list);
      return cloneValue(computation);
    },
    listRatingDeltaComputations(processingRequestId) {
      return (ratingComputationsByRequestId.get(processingRequestId) ?? []).map(cloneValue);
    },
    savePersistenceAttempt(attempt) {
      const list = persistenceAttemptsByComputationId.get(attempt.ratingDeltaComputationId) ?? [];
      list.push(cloneValue(attempt));
      persistenceAttemptsByComputationId.set(attempt.ratingDeltaComputationId, list);
      return cloneValue(attempt);
    },
    listPersistenceAttempts(ratingDeltaComputationId) {
      const list = persistenceAttemptsByComputationId.get(ratingDeltaComputationId);
      if (!list) {
        return [];
      }
      return list.map(cloneValue);
    },
    saveReconciliationItem(item) {
      const list = reconciliationItemsByRequestId.get(item.processingRequestId) ?? [];
      list.push(cloneValue(item));
      reconciliationItemsByRequestId.set(item.processingRequestId, list);
      reconciliationItemsById.set(item.reconciliationItemId, cloneValue(item));
      return cloneValue(item);
    },
    listReconciliationItems(processingRequestId) {
      const list = reconciliationItemsByRequestId.get(processingRequestId);
      if (!list) {
        return [];
      }
      return list.map(cloneValue);
    },
    findReconciliationItem(processingRequestId, participantAccountId) {
      const list = reconciliationItemsByRequestId.get(processingRequestId) ?? [];
      const match = list.find(
        (item) => item.participantAccountId === participantAccountId
      );
      return match ? cloneValue(match) : null;
    },
    updateReconciliationItem(reconciliationItemId, updater) {
      if (!reconciliationItemsById.has(reconciliationItemId)) {
        return null;
      }

      const nextValue = updater(cloneValue(reconciliationItemsById.get(reconciliationItemId)));
      reconciliationItemsById.set(reconciliationItemId, cloneValue(nextValue));

      const list = reconciliationItemsByRequestId.get(nextValue.processingRequestId);
      const updatedList = list
        ? list.map((item) =>
          item.reconciliationItemId === reconciliationItemId ? cloneValue(nextValue) : item
        )
        : [];
      reconciliationItemsByRequestId.set(nextValue.processingRequestId, updatedList);

      return cloneValue(nextValue);
    },
    listPendingReconciliationItems(processingRequestId) {
      return (reconciliationItemsByRequestId.get(processingRequestId) ?? [])
        .filter((item) => item.reconciliationStatus === 'pending_retry')
        .map(cloneValue);
    },
    savePostMatchRatingOutcome(outcome) {
      outcomesByMatchAndAccount.set(outcomeKey(outcome.matchId, outcome.requestingAccountId), cloneValue(outcome));
      return cloneValue(outcome);
    },
    getPostMatchRatingOutcome(matchId, accountId) {
      const entry = outcomesByMatchAndAccount.get(outcomeKey(matchId, accountId));
      return entry ? cloneValue(entry) : null;
    },
    listPostMatchRatingOutcomes(matchId) {
      return [...outcomesByMatchAndAccount.entries()]
        .filter(([key]) => key.startsWith(`${matchId}::`))
        .map(([, value]) => cloneValue(value));
    },
    hasAppliedRating(matchId, accountId) {
      const entry = appliedUpdatesByMatchAndAccount.get(outcomeKey(matchId, accountId));
      return Boolean(entry && !entry.neutralized);
    },
    applyRatingUpdate({ accountId, matchId, nextEloRating }) {
      consumePersistenceFailure(accountId);

      const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
      if (!profile) {
        throw createStorageUnavailableError('No competitive rating profile exists for this account.');
      }

      const updated = playerCompetitiveProfileModel.updateByAccountId({
        accountId,
        eloRating: nextEloRating,
        matchHistoryEnabled: profile.matchHistoryEnabled
      });
      appliedUpdatesByMatchAndAccount.set(outcomeKey(matchId, accountId), {
        accountId,
        appliedAt: clock.now().toISOString(),
        matchId,
        nextEloRating
      });
      return updated;
    },
    reverseRatingUpdate({ accountId, matchId, previousEloRating }) {
      const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
      if (!profile) {
        throw createStorageUnavailableError('No competitive rating profile exists for this account.');
      }

      const updated = playerCompetitiveProfileModel.updateByAccountId({
        accountId,
        eloRating: previousEloRating,
        matchHistoryEnabled: profile.matchHistoryEnabled
      });
      appliedUpdatesByMatchAndAccount.set(outcomeKey(matchId, accountId), {
        accountId,
        appliedAt: clock.now().toISOString(),
        matchId,
        nextEloRating: previousEloRating,
        neutralized: true
      });
      return updated;
    },
    readCurrentRating(accountId) {
      const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
      return profile
        ? {
            accountId,
            eloRating: Number(profile.eloRating),
            initializedAt: profile.initializedAt
          }
        : null;
    },
    createId() {
      return `rating-${randomUUID()}`;
    }
  };
}

export {
  readFailureCount,
  decrementFailureCount
};
