/* Purpose: Orchestrate UC-12 pre-match powerup state retrieval, save/replace validation, retry handling, and lock outcomes. */
import {
  createLoadoutSaveAttempt,
  LOADOUT_SAVE_STATE
} from '../../models/matchSetup/loadoutSaveAttempt.js';
import {
  createMatchPowerupLoadout,
  MATCH_POWERUP_LOADOUT_STATE
} from '../../models/matchSetup/matchPowerupLoadout.js';
import { LOADOUT_VALIDATION_STATE } from '../../models/matchSetup/loadoutValidationResult.js';
import {
  createPowerupCatalogOption,
  POWERUP_AVAILABILITY_STATE
} from '../../models/matchSetup/powerupCatalogOption.js';
import {
  createUpcomingMatchSetupSession,
  SELECTION_DATA_STATE,
  SETUP_WINDOW_STATE
} from '../../models/matchSetup/upcomingMatchSetupSession.js';

const DEFAULT_MATCH_MODE = 'private_lobby_standard';
const DEFAULT_SELECTION_LIMIT = 2;
const STARTER_DEFAULT_SELECTION_COUNT = 1;
const DEFAULT_POWERUP_OPTION_BLUEPRINTS = Object.freeze([
  Object.freeze({
    description: 'Earn double score for your next valid chain submission.',
    displayName: 'Double Down',
    powerupId: 'powerup-double-down'
  }),
  Object.freeze({
    description: 'Block one opponent submission attempt during your next defensive window.',
    displayName: 'Shield',
    powerupId: 'powerup-shield'
  }),
  Object.freeze({
    description: 'Shorten your next turn timer without skipping turn ownership.',
    displayName: 'Time Warp',
    powerupId: 'powerup-time-warp'
  })
]);

function toKey(matchId, participantId) {
  return `${matchId}::${participantId}`;
}

function arraysEqual(left, right) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => value === right[index]);
}

function normalizeSelectedPowerupIds(selectedPowerupIds, { preserveDuplicates = false } = {}) {
  if (!Array.isArray(selectedPowerupIds)) {
    throw new Error('selectedPowerupIds must be an array.');
  }

  const normalizedIds = [];
  const seen = new Set();
  for (const value of selectedPowerupIds) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      continue;
    }

    const normalized = value.trim();
    if (!preserveDuplicates && seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    normalizedIds.push(normalized);
  }

  return normalizedIds;
}

function toConfirmedLoadoutView(loadout) {
  if (!loadout) {
    return null;
  }

  return {
    confirmedAt: loadout.confirmedAt,
    isIntentionalEmpty: loadout.isIntentionalEmpty,
    selectedPowerupIds: [...loadout.selectedPowerupIds],
    selectionCount: loadout.selectionCount
  };
}

function buildCurrentSavedLoadoutMessage(confirmedLoadout) {
  if (!confirmedLoadout) {
    return 'No loadout is currently saved.';
  }

  if (confirmedLoadout.isIntentionalEmpty) {
    return 'An intentionally empty loadout is currently saved.';
  }

  return 'The latest confirmed loadout is currently active.';
}

function normalizePowerupOptionBlueprints(powerupOptionBlueprints) {
  if (!Array.isArray(powerupOptionBlueprints) || powerupOptionBlueprints.length === 0) {
    return DEFAULT_POWERUP_OPTION_BLUEPRINTS;
  }

  const normalizedBlueprints = powerupOptionBlueprints
    .filter(
      (blueprint) =>
        typeof blueprint?.powerupId === 'string' &&
        blueprint.powerupId.trim().length > 0 &&
        typeof blueprint?.displayName === 'string' &&
        blueprint.displayName.trim().length > 0 &&
        typeof blueprint?.description === 'string' &&
        blueprint.description.trim().length > 0
    )
    .map((blueprint) =>
      Object.freeze({
        description: blueprint.description.trim(),
        displayName: blueprint.displayName.trim(),
        powerupId: blueprint.powerupId.trim()
      })
    );

  return normalizedBlueprints.length > 0
    ? normalizedBlueprints
    : DEFAULT_POWERUP_OPTION_BLUEPRINTS;
}

function createDefaultPowerupOptions(lastEvaluatedAt, powerupOptionBlueprints = null) {
  const optionBlueprints = normalizePowerupOptionBlueprints(powerupOptionBlueprints);

  return optionBlueprints.map((blueprint) =>
    createPowerupCatalogOption({
      ...blueprint,
      availabilityState: POWERUP_AVAILABILITY_STATE.AVAILABLE,
      lastEvaluatedAt,
      selectable: true,
      unavailabilityReason: null
    })
  );
}

function selectStarterDefaultPowerupIds({
  powerupOptions,
  selectionLimit
}) {
  const cappedSelectionCount = Math.max(
    0,
    Math.min(selectionLimit, STARTER_DEFAULT_SELECTION_COUNT)
  );
  if (cappedSelectionCount === 0) {
    return [];
  }

  return powerupOptions
    .filter((option) => option.selectable)
    .slice(0, cappedSelectionCount)
    .map((option) => option.powerupId);
}

/**
 * Create one UC-12 pre-match powerup loadout orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchStartLoadoutAssignmentService: ReturnType<import('./matchStartLoadoutAssignmentService.js').createMatchStartLoadoutAssignmentService>,
 *   saveRecoveryService: ReturnType<import('./prematchPowerupSaveRecoveryService.js').createPrematchPowerupSaveRecoveryService>,
 *   testControls?: {
 *     prematchPowerupPersistenceFailuresByMatchParticipant?: Record<string, number>
 *   },
 *   validationService: ReturnType<import('./prematchPowerupLoadoutValidationService.js').createPrematchPowerupLoadoutValidationService>
 * }} options
 */
export function createPrematchPowerupLoadoutService({
  clock,
  matchStartLoadoutAssignmentService,
  saveRecoveryService,
  testControls = {},
  validationService
}) {
  let loadoutSequence = 0;
  let saveAttemptSequence = 0;
  const sessionsByMatchParticipant = new Map();
  const optionsByMatchParticipant = new Map();
  const loadoutsByMatchParticipant = new Map();
  const saveAttemptsByMatchParticipant = new Map();
  const pendingRetryByMatchParticipant = new Map();
  const persistenceFailuresByMatchParticipant = new Map(
    Object.entries(testControls.prematchPowerupPersistenceFailuresByMatchParticipant ?? {})
  );

  function nextLoadoutId() {
    loadoutSequence += 1;
    return `loadout-${loadoutSequence}`;
  }

  function nextSaveAttemptId() {
    saveAttemptSequence += 1;
    return `save-attempt-${saveAttemptSequence}`;
  }

  function getLatestConfirmedLoadout(matchId, participantId) {
    const key = toKey(matchId, participantId);
    const loadouts = loadoutsByMatchParticipant.get(key) ?? [];
    const session = sessionsByMatchParticipant.get(key);
    if (!session || !session.currentConfirmedLoadoutId) {
      return null;
    }

    return loadouts.find((loadout) => loadout.loadoutId === session.currentConfirmedLoadoutId) ?? null;
  }

  function consumePersistenceFailure(matchId, participantId) {
    const key = toKey(matchId, participantId);
    const failuresRemaining = persistenceFailuresByMatchParticipant.get(key) ?? 0;
    if (failuresRemaining <= 0) {
      return false;
    }

    persistenceFailuresByMatchParticipant.set(key, failuresRemaining - 1);
    return true;
  }

  function appendSaveAttempt(matchId, participantId, saveAttempt) {
    const key = toKey(matchId, participantId);
    const existing = saveAttemptsByMatchParticipant.get(key) ?? [];
    saveAttemptsByMatchParticipant.set(key, [...existing, saveAttempt]);
  }

  function updateSession(matchId, participantId, updater) {
    const key = toKey(matchId, participantId);
    const current = sessionsByMatchParticipant.get(key);
    if (!current) {
      return null;
    }

    const updated = updater(current);
    sessionsByMatchParticipant.set(key, updated);
    return updated;
  }

  function buildLockedSaveResponse({
    matchId,
    participantId,
    sourceSaveAttemptId = null
  }) {
    const key = toKey(matchId, participantId);
    const pendingRetry = pendingRetryByMatchParticipant.get(key) ?? null;
    const latestConfirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);
    const record = matchStartLoadoutAssignmentService.recordAssignment({
      latestConfirmedLoadoutId: latestConfirmedLoadout?.loadoutId ?? null,
      matchId,
      participantId,
      retainedPriorConfirmed:
        Boolean(pendingRetry?.priorConfirmedLoadoutId) && Boolean(latestConfirmedLoadout),
      sourceSaveAttemptId: sourceSaveAttemptId ?? pendingRetry?.saveAttemptId ?? null
    });

    updateSession(matchId, participantId, (session) =>
      createUpcomingMatchSetupSession({
        ...session,
        matchStartLoadoutRecordId: record.recordId,
        updatedAt: clock.now().toISOString()
      })
    );

    return {
      body: {
        candidateLoadoutApplied: false,
        currentConfirmedLoadout: toConfirmedLoadoutView(latestConfirmedLoadout),
        matchStartLoadoutStatus: record.startingLoadoutStatus,
        nextStep: 'proceed_to_match_state',
        playerMessage: record.messageText,
        saveStatus: 'setup_window_locked'
      },
      httpStatus: 409
    };
  }

  async function persistConfirmedLoadout({
    candidateLoadout,
    key,
    matchId,
    participantId,
    priorConfirmedLoadout
  }) {
    if (consumePersistenceFailure(matchId, participantId)) {
      throw saveRecoveryService.createTemporarySaveFailure();
    }

    const confirmedAt = clock.now().toISOString();
    const confirmedLoadout = createMatchPowerupLoadout({
      ...candidateLoadout,
      confirmedAt,
      loadoutState: MATCH_POWERUP_LOADOUT_STATE.CONFIRMED
    });

    const existingLoadouts = loadoutsByMatchParticipant.get(key) ?? [];
    const updatedLoadouts = existingLoadouts.map((existingLoadout) => {
      if (priorConfirmedLoadout && existingLoadout.loadoutId === priorConfirmedLoadout.loadoutId) {
        return createMatchPowerupLoadout({
          ...existingLoadout,
          confirmedAt: existingLoadout.confirmedAt ?? confirmedAt,
          loadoutState: MATCH_POWERUP_LOADOUT_STATE.SUPERSEDED,
          supersededByLoadoutId: confirmedLoadout.loadoutId
        });
      }

      return existingLoadout;
    });
    loadoutsByMatchParticipant.set(key, [...updatedLoadouts, confirmedLoadout]);

    updateSession(matchId, participantId, (session) =>
      createUpcomingMatchSetupSession({
        ...session,
        currentConfirmedLoadoutId: confirmedLoadout.loadoutId,
        updatedAt: clock.now().toISOString()
      })
    );

    return {
      confirmedLoadout,
      confirmedLoadoutId: confirmedLoadout.loadoutId
    };
  }

  return {
    /**
     * Seed one participant setup context and visible option catalog for tests or orchestrators.
     * @param {{
     *   currentConfirmedLoadout?: ReturnType<typeof createMatchPowerupLoadout> | null,
     *   powerupOptions?: Array<ReturnType<import('../../models/matchSetup/powerupCatalogOption.js').createPowerupCatalogOption>>,
     *   session: ReturnType<typeof createUpcomingMatchSetupSession>
     * }} payload
     */
    seedSetupSession({
      currentConfirmedLoadout = null,
      powerupOptions = [],
      session
    }) {
      const key = toKey(session.matchId, session.participantId);
      const normalizedSession = createUpcomingMatchSetupSession({
        ...session,
        currentConfirmedLoadoutId: currentConfirmedLoadout?.loadoutId ?? session.currentConfirmedLoadoutId ?? null
      });

      sessionsByMatchParticipant.set(key, normalizedSession);
      optionsByMatchParticipant.set(key, powerupOptions.map((option) => ({ ...option })));
      loadoutsByMatchParticipant.set(
        key,
        currentConfirmedLoadout ? [createMatchPowerupLoadout(currentConfirmedLoadout)] : []
      );
      saveAttemptsByMatchParticipant.set(key, []);
      pendingRetryByMatchParticipant.delete(key);
    },

    /**
     * Ensure one participant-scoped setup session exists for lobby-time pre-match configuration.
     * The first-time seed includes a starter confirmed default loadout so players who do not edit
     * still begin with a deterministic baseline loadout.
     * @param {{
     *   matchId: string,
     *   matchMode?: string,
     *   participantId: string,
     *   participantRole: 'guest_user' | 'registered_user',
     *   powerupOptionBlueprints?: Array<{ powerupId: string, displayName: string, description: string }> | null,
     *   selectionLimit?: number,
     *   setupWindowState?: 'open' | 'locked' | 'started'
     * }} payload
     */
    ensureSetupSession({
      matchId,
      matchMode = DEFAULT_MATCH_MODE,
      participantId,
      participantRole,
      powerupOptionBlueprints = null,
      selectionLimit = DEFAULT_SELECTION_LIMIT,
      setupWindowState = SETUP_WINDOW_STATE.OPEN
    }) {
      const key = toKey(matchId, participantId);
      const existingSession = sessionsByMatchParticipant.get(key) ?? null;
      if (existingSession) {
        return existingSession;
      }

      const updatedAt = clock.now().toISOString();
      const normalizedSelectionLimit = Math.max(
        0,
        Number.isInteger(selectionLimit) ? selectionLimit : DEFAULT_SELECTION_LIMIT
      );
      const defaultPowerupOptions = createDefaultPowerupOptions(
        updatedAt,
        powerupOptionBlueprints
      );
      const starterDefaultPowerupIds = selectStarterDefaultPowerupIds({
        powerupOptions: defaultPowerupOptions,
        selectionLimit: normalizedSelectionLimit
      });
      const starterConfirmedLoadout = createMatchPowerupLoadout({
        confirmedAt: updatedAt,
        loadoutId: nextLoadoutId(),
        loadoutState: MATCH_POWERUP_LOADOUT_STATE.CONFIRMED,
        matchId,
        participantId,
        selectedPowerupIds: starterDefaultPowerupIds
      });
      const session = createUpcomingMatchSetupSession({
        matchId,
        matchMode,
        participantId,
        participantRole,
        selectionDataState: SELECTION_DATA_STATE.AVAILABLE,
        selectionLimit: normalizedSelectionLimit,
        setupWindowState,
        updatedAt
      });
      this.seedSetupSession({
        currentConfirmedLoadout: starterConfirmedLoadout,
        powerupOptions: defaultPowerupOptions,
        session
      });

      return sessionsByMatchParticipant.get(key) ?? null;
    },

    /**
     * Configure one deterministic persistence-failure budget for transient save-retry tests.
     * @param {{ failuresRemaining: number, matchId: string, participantId: string }} payload
     */
    setPersistenceFailures({
      failuresRemaining,
      matchId,
      participantId
    }) {
      persistenceFailuresByMatchParticipant.set(toKey(matchId, participantId), failuresRemaining);
    },

    /**
     * Update one participant session setup-window state.
     * @param {{ matchId: string, participantId: string, setupWindowState: 'open' | 'locked' | 'started' }} payload
     */
    setSetupWindowState({
      matchId,
      participantId,
      setupWindowState
    }) {
      return updateSession(matchId, participantId, (session) =>
        createUpcomingMatchSetupSession({
          ...session,
          setupWindowState,
          updatedAt: clock.now().toISOString()
        })
      );
    },

    /**
     * Update one participant session selection-data availability state.
     * @param {{ matchId: string, participantId: string, selectionDataState: 'available' | 'temporarily_unavailable' }} payload
     */
    setSelectionDataState({
      matchId,
      participantId,
      selectionDataState
    }) {
      return updateSession(matchId, participantId, (session) =>
        createUpcomingMatchSetupSession({
          ...session,
          selectionDataState,
          updatedAt: clock.now().toISOString()
        })
      );
    },

    /**
     * Update one option availability state inside a participant-scoped setup session.
     * @param {{
     *   availabilityState: 'available' | 'mode_ineligible',
     *   matchId: string,
     *   participantId: string,
     *   powerupId: string,
     *   unavailabilityReason?: string | null
     * }} payload
     */
    setOptionAvailability({
      availabilityState,
      matchId,
      participantId,
      powerupId,
      unavailabilityReason = null
    }) {
      const key = toKey(matchId, participantId);
      const options = optionsByMatchParticipant.get(key) ?? [];
      optionsByMatchParticipant.set(
        key,
        options.map((option) => {
          if (option.powerupId !== powerupId) {
            return option;
          }

          return {
            ...option,
            availabilityState,
            lastEvaluatedAt: clock.now().toISOString(),
            selectable: availabilityState === POWERUP_AVAILABILITY_STATE.AVAILABLE,
            unavailabilityReason:
              availabilityState === POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE
                ? (unavailabilityReason ?? 'Unavailable for this match mode.')
                : null
          };
        })
      );
    },

    /**
     * Return true when one participant-scoped setup session exists.
     * @param {{ matchId: string, participantId: string }} payload
     */
    hasSetupSession({
      matchId,
      participantId
    }) {
      return sessionsByMatchParticipant.has(toKey(matchId, participantId));
    },

    /**
     * Retrieve the participant setup-session payload for GET selection-state responses.
     * @param {{ matchId: string, participantId: string }} payload
     */
    getSelectionState({
      matchId,
      participantId
    }) {
      const key = toKey(matchId, participantId);
      const session = sessionsByMatchParticipant.get(key) ?? null;
      if (!session) {
        return {
          body: {
            errorCode: 'PREMATCH_LOADOUT_NOT_FOUND',
            message: 'No pre-match powerup setup session is available for this participant.'
          },
          httpStatus: 404
        };
      }

      const currentConfirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);
      if (session.selectionDataState === SELECTION_DATA_STATE.TEMPORARILY_UNAVAILABLE) {
        return {
          body: {
            confirmationAllowed: false,
            currentConfirmedLoadout: toConfirmedLoadoutView(currentConfirmedLoadout),
            matchId,
            playerMessage:
              'Pre-match powerup selection is temporarily unavailable until current option data is restored.',
            selectionDataState: session.selectionDataState,
            setupWindowState: session.setupWindowState
          },
          httpStatus: 503
        };
      }

      const powerupOptions = optionsByMatchParticipant.get(key) ?? [];
      return {
        body: {
          currentConfirmedLoadout: toConfirmedLoadoutView(currentConfirmedLoadout),
          currentSavedLoadoutMessage: buildCurrentSavedLoadoutMessage(currentConfirmedLoadout),
          defaultAtMatchStartIfUnconfirmed: session.defaultAtMatchStartIfUnconfirmed,
          matchId,
          powerupOptions,
          selectionDataState: session.selectionDataState,
          selectionLimit: session.selectionLimit,
          setupWindowState: session.setupWindowState
        },
        httpStatus: 200
      };
    },

    /**
     * Save or replace one candidate pre-match loadout for one participant.
     * @param {{ matchId: string, participantId: string, selectedPowerupIds: string[] }} payload
     */
    async saveLoadout({
      matchId,
      participantId,
      selectedPowerupIds
    }) {
      const key = toKey(matchId, participantId);
      const session = sessionsByMatchParticipant.get(key);
      if (!session) {
        return {
          body: {
            errorCode: 'PREMATCH_LOADOUT_NOT_FOUND',
            message: 'No pre-match powerup setup session is available for this participant.'
          },
          httpStatus: 404
        };
      }

      if (session.setupWindowState !== SETUP_WINDOW_STATE.OPEN) {
        return buildLockedSaveResponse({
          matchId,
          participantId
        });
      }

      const normalizedSelection = normalizeSelectedPowerupIds(selectedPowerupIds, {
        preserveDuplicates: session.matchMode === 'public_lobby_standard'
      });
      const optionsByPowerupId = new Map(
        (optionsByMatchParticipant.get(key) ?? []).map((option) => [option.powerupId, option])
      );
      const validationResult = validationService.validate({
        candidatePowerupIds: normalizedSelection,
        optionsByPowerupId,
        session
      });
      const currentConfirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);

      if (validationResult.validationState === LOADOUT_VALIDATION_STATE.SELECTION_DATA_UNAVAILABLE) {
        return {
          body: {
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: toConfirmedLoadoutView(currentConfirmedLoadout),
            playerMessage: validationResult.messageText,
            saveStatus: 'selection_data_unavailable'
          },
          httpStatus: 503
        };
      }

      if (validationResult.validationState === LOADOUT_VALIDATION_STATE.SETUP_WINDOW_LOCKED) {
        return buildLockedSaveResponse({
          matchId,
          participantId
        });
      }

      if (validationResult.validationState !== LOADOUT_VALIDATION_STATE.VALID) {
        pendingRetryByMatchParticipant.delete(key);
        return {
          body: {
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: toConfirmedLoadoutView(currentConfirmedLoadout),
            invalidPowerupIds: validationResult.invalidPowerupIds,
            reasonCode:
              validationResult.validationState === LOADOUT_VALIDATION_STATE.OVER_LIMIT
                ? 'over_limit'
                : 'contains_mode_ineligible',
            saveStatus: 'rejected_invalid_loadout',
            selectionLimit: session.selectionLimit,
            warningMessage: validationResult.messageText
          },
          httpStatus: 422
        };
      }

      const pendingRetry = pendingRetryByMatchParticipant.get(key) ?? null;
      const retryUsesSameCandidate =
        Boolean(pendingRetry) && arraysEqual(normalizedSelection, pendingRetry.selectedPowerupIds);
      const candidateLoadout = createMatchPowerupLoadout({
        loadoutId: retryUsesSameCandidate ? pendingRetry.candidateLoadoutId : nextLoadoutId(),
        loadoutState: MATCH_POWERUP_LOADOUT_STATE.DRAFT,
        matchId,
        participantId,
        selectedPowerupIds: normalizedSelection
      });
      const saveAttemptId = nextSaveAttemptId();
      const firstAttemptAt = clock.now().toISOString();
      const priorConfirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);

      const recoveryOutcome = await saveRecoveryService.recoverSave({
        isSetupWindowOpen: () =>
          saveRecoveryService.isSetupWindowOpen(
            sessionsByMatchParticipant.get(key)?.setupWindowState ?? SETUP_WINDOW_STATE.LOCKED
          ),
        saveOnce: async () =>
          persistConfirmedLoadout({
            candidateLoadout,
            key,
            matchId,
            participantId,
            priorConfirmedLoadout
          })
      });

      if (recoveryOutcome.saveState === LOADOUT_SAVE_STATE.CONFIRMED) {
        pendingRetryByMatchParticipant.delete(key);
        const confirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);
        const confirmationMessage =
          confirmedLoadout?.isIntentionalEmpty === true
            ? 'Empty loadout confirmed and saved for this match.'
            : 'Loadout confirmed and saved for this match.';
        appendSaveAttempt(
          matchId,
          participantId,
          createLoadoutSaveAttempt({
            automaticRetryCount: recoveryOutcome.automaticRetryCount,
            candidateLoadoutId: candidateLoadout.loadoutId,
            firstAttemptAt,
            matchId,
            participantId,
            playerMessage: confirmationMessage,
            priorConfirmedLoadoutId: priorConfirmedLoadout?.loadoutId ?? null,
            resolvedAt: recoveryOutcome.recoveredAt,
            resultingConfirmedLoadoutId: recoveryOutcome.resultingConfirmedLoadoutId,
            retrySourceAttemptId: pendingRetry?.saveAttemptId ?? null,
            saveAttemptId,
            saveState: LOADOUT_SAVE_STATE.CONFIRMED
          })
        );
        return {
          body: {
            activeSavedChoice: true,
            confirmationMessage,
            confirmedAt: confirmedLoadout?.confirmedAt ?? recoveryOutcome.recoveredAt,
            isIntentionalEmpty: confirmedLoadout?.isIntentionalEmpty ?? false,
            loadoutId: confirmedLoadout?.loadoutId ?? candidateLoadout.loadoutId,
            replacedPreviousLoadout:
              Boolean(priorConfirmedLoadout) &&
              priorConfirmedLoadout?.loadoutId !== confirmedLoadout?.loadoutId,
            saveStatus: 'confirmed',
            selectedPowerupIds: [...(confirmedLoadout?.selectedPowerupIds ?? normalizedSelection)],
            selectionCount: confirmedLoadout?.selectionCount ?? normalizedSelection.length
          },
          httpStatus: 200
        };
      }

      if (recoveryOutcome.saveState === LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED) {
        const playerMessage = priorConfirmedLoadout
          ? 'Save is still pending after one automatic retry. Your earlier confirmed loadout remains current.'
          : 'Save is still pending after one automatic retry. No loadout is currently saved.';
        pendingRetryByMatchParticipant.set(key, {
          candidateLoadoutId: candidateLoadout.loadoutId,
          priorConfirmedLoadoutId: priorConfirmedLoadout?.loadoutId ?? null,
          saveAttemptId,
          selectedPowerupIds: normalizedSelection
        });
        appendSaveAttempt(
          matchId,
          participantId,
          createLoadoutSaveAttempt({
            automaticRetryCount: recoveryOutcome.automaticRetryCount,
            candidateLoadoutId: candidateLoadout.loadoutId,
            firstAttemptAt,
            matchId,
            participantId,
            playerMessage,
            priorConfirmedLoadoutId: priorConfirmedLoadout?.loadoutId ?? null,
            resolvedAt: recoveryOutcome.recoveredAt,
            resultingConfirmedLoadoutId: null,
            retrySourceAttemptId: pendingRetry?.saveAttemptId ?? null,
            saveAttemptId,
            saveState: LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED
          })
        );
        return {
          body: {
            automaticRetryCount: recoveryOutcome.automaticRetryCount,
            candidateLoadoutApplied: false,
            currentConfirmedLoadout: toConfirmedLoadoutView(priorConfirmedLoadout),
            currentConfirmedLoadoutRetained: Boolean(priorConfirmedLoadout),
            manualRetryAcceptsEditedSelection: true,
            nextStep: 'retry_manually',
            playerMessage,
            saveStatus: 'manual_retry_required'
          },
          httpStatus: 503
        };
      }

      appendSaveAttempt(
        matchId,
        participantId,
        createLoadoutSaveAttempt({
          automaticRetryCount: recoveryOutcome.automaticRetryCount,
          candidateLoadoutId: candidateLoadout.loadoutId,
          firstAttemptAt,
          matchId,
          participantId,
          playerMessage: 'Setup window locked before the loadout save could complete.',
          priorConfirmedLoadoutId: priorConfirmedLoadout?.loadoutId ?? null,
          resolvedAt: recoveryOutcome.recoveredAt,
          resultingConfirmedLoadoutId: null,
          retrySourceAttemptId: pendingRetry?.saveAttemptId ?? null,
          saveAttemptId,
          saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
        })
      );
      return buildLockedSaveResponse({
        matchId,
        participantId,
        sourceSaveAttemptId: saveAttemptId
      });
    },

    /**
     * Record the final authoritative match-start assignment for one participant.
     * @param {{ matchId: string, participantId: string }} payload
     */
    recordMatchStartLoadoutAssignment({
      matchId,
      participantId
    }) {
      const key = toKey(matchId, participantId);
      const session = sessionsByMatchParticipant.get(key);
      if (!session) {
        return null;
      }

      const pendingRetry = pendingRetryByMatchParticipant.get(key) ?? null;
      const latestConfirmedLoadout = getLatestConfirmedLoadout(matchId, participantId);
      const record = matchStartLoadoutAssignmentService.recordAssignment({
        latestConfirmedLoadoutId: latestConfirmedLoadout?.loadoutId ?? null,
        matchId,
        participantId,
        retainedPriorConfirmed: Boolean(pendingRetry?.priorConfirmedLoadoutId),
        sourceSaveAttemptId: pendingRetry?.saveAttemptId ?? null
      });
      updateSession(matchId, participantId, (currentSession) =>
        createUpcomingMatchSetupSession({
          ...currentSession,
          matchStartLoadoutRecordId: record.recordId,
          updatedAt: clock.now().toISOString()
        })
      );
      return record;
    },

    /**
     * Expose one deterministic snapshot for tests.
     * @param {{ matchId: string, participantId: string }} payload
     */
    getDebugSnapshot({
      matchId,
      participantId
    }) {
      const key = toKey(matchId, participantId);
      return {
        currentConfirmedLoadout: getLatestConfirmedLoadout(matchId, participantId),
        pendingRetry: pendingRetryByMatchParticipant.get(key) ?? null,
        saveAttempts: saveAttemptsByMatchParticipant.get(key) ?? [],
        session: sessionsByMatchParticipant.get(key) ?? null
      };
    }
  };
}
