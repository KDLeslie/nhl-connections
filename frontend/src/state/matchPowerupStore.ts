/* Purpose: Manage UC-13/UC-14 in-match powerup UI state, activation outcomes, realtime sequencing, and reconnect resync. */
import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  activateMatchPowerup,
  getMatchPowerupOptions,
  resyncMatchPowerups
} from '../services/matchPowerupService';
import type {
  MatchPowerupActivationOutcome,
  MatchPowerupBlockTargetCatalog,
  MatchPowerupListTeamsResult,
  MatchPowerupOption,
  MatchPowerupRealtimeEvent
} from '../services/matchPowerupTypes';

export type MatchPowerupLoadState = 'error' | 'idle' | 'loaded' | 'loading';
export type MatchPowerupBannerTone = 'error' | 'info' | 'success';

export interface MatchPowerupBanner {
  message: string;
  tone: MatchPowerupBannerTone;
}

export interface MatchPowerupState {
  activationInFlight: boolean;
  banner: MatchPowerupBanner | null;
  blockTargetCatalog: MatchPowerupBlockTargetCatalog | null;
  listTeamsResult: MatchPowerupListTeamsResult | null;
  lastActivationOutcome: MatchPowerupActivationOutcome | null;
  lastActivationRequestId: string | null;
  loadState: MatchPowerupLoadState;
  matchId: string | null;
  matchStateAllowsPowerups: boolean;
  participantId: string | null;
  powerups: MatchPowerupOption[];
  selectedPowerupId: string | null;
  selectedTargetParticipantId: string | null;
  staleVersionDrops: number;
  stateVersion: number;
}

/**
 * Create the initial UI state before loading any in-match powerups.
 */
export function createInitialMatchPowerupState(): MatchPowerupState {
  return {
    activationInFlight: false,
    banner: null,
    blockTargetCatalog: null,
    listTeamsResult: null,
    lastActivationOutcome: null,
    lastActivationRequestId: null,
    loadState: 'idle',
    matchId: null,
    matchStateAllowsPowerups: false,
    participantId: null,
    powerups: [],
    selectedPowerupId: null,
    selectedTargetParticipantId: null,
    staleVersionDrops: 0,
    stateVersion: 0
  };
}

function findPowerupById(powerups: MatchPowerupOption[], powerupId: string | null) {
  if (!powerupId) {
    return null;
  }

  return powerups.find((powerup) => powerup.powerupId === powerupId) ?? null;
}

function normalizeOptionalString(value: unknown) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBlockTargetSelection(selection: string | null) {
  const normalizedSelection = normalizeOptionalString(selection);
  if (!normalizedSelection) {
    return null;
  }

  const separatorIndex = normalizedSelection.indexOf(':');
  if (separatorIndex === -1) {
    return null;
  }

  const criterionType = normalizedSelection.slice(0, separatorIndex);
  const criterionValue = normalizeOptionalString(normalizedSelection.slice(separatorIndex + 1));
  if (!criterionValue || (criterionType !== 'team' && criterionType !== 'year')) {
    return null;
  }

  return {
    criterionType,
    criterionValue
  };
}

function parseListTeamsResult(input: unknown): MatchPowerupListTeamsResult | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const candidate = input as {
    currentPlayerDisplayName?: unknown;
    currentPlayerId?: unknown;
    generatedAt?: unknown;
    teams?: unknown;
  };
  const currentPlayerId = normalizeOptionalString(candidate.currentPlayerId);
  const currentPlayerDisplayName = normalizeOptionalString(candidate.currentPlayerDisplayName);
  const generatedAt = normalizeOptionalString(candidate.generatedAt);
  if (!currentPlayerId || !currentPlayerDisplayName || !generatedAt || !Array.isArray(candidate.teams)) {
    return null;
  }

  const teams = candidate.teams
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }

      const teamCandidate = entry as {
        seasonLabel?: unknown;
        teamDisplayName?: unknown;
        teamId?: unknown;
      };
      const teamId = normalizeOptionalString(teamCandidate.teamId);
      const seasonLabel = normalizeOptionalString(teamCandidate.seasonLabel);
      if (!teamId || !seasonLabel) {
        return null;
      }

      const normalizedDisplayName = normalizeOptionalString(teamCandidate.teamDisplayName);
      return {
        seasonLabel,
        teamDisplayName: normalizedDisplayName,
        teamId
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return {
    currentPlayerDisplayName,
    currentPlayerId,
    generatedAt,
    teams
  };
}

function parseBlockTargetCatalog(input: unknown): MatchPowerupBlockTargetCatalog | null {
  if (!input || typeof input !== 'object') {
    return null;
  }

  const candidate = input as {
    teamOptions?: unknown;
    yearOptions?: unknown;
  };
  if (!Array.isArray(candidate.teamOptions) || !Array.isArray(candidate.yearOptions)) {
    return null;
  }

  const teamOptions = candidate.teamOptions
    .map((option) => normalizeOptionalString(option))
    .filter((option): option is string => Boolean(option));
  const yearOptions = candidate.yearOptions
    .map((option) => normalizeOptionalString(option))
    .filter((option): option is string => Boolean(option));

  return {
    teamOptions,
    yearOptions
  };
}

function readListTeamsResultFromState({
  participantId,
  stateSnapshot
}: {
  participantId: string | null;
  stateSnapshot: Record<string, unknown> | null | undefined;
}) {
  if (!stateSnapshot || typeof stateSnapshot !== 'object') {
    return null;
  }

  const stateCandidate = stateSnapshot as {
    lastPowerupActivation?: unknown;
    listTeamsResult?: unknown;
  };
  if (
    stateCandidate.lastPowerupActivation &&
    typeof stateCandidate.lastPowerupActivation === 'object'
  ) {
    const activationCandidate = stateCandidate.lastPowerupActivation as {
      activatedByParticipantId?: unknown;
      listTeamsResult?: unknown;
    };
    const activatedByParticipantId = normalizeOptionalString(activationCandidate.activatedByParticipantId);
    if (
      participantId &&
      activatedByParticipantId &&
      activatedByParticipantId !== participantId
    ) {
      return null;
    }

    const fromActivation = parseListTeamsResult(activationCandidate.listTeamsResult);
    if (fromActivation) {
      return fromActivation;
    }
  }

  if (participantId) {
    return null;
  }

  return parseListTeamsResult(stateCandidate.listTeamsResult);
}

function isRealtimeEventVisibleToParticipant({
  affectedParticipantIds,
  participantId
}: {
  affectedParticipantIds: unknown;
  participantId: string | null;
}) {
  if (!participantId || !Array.isArray(affectedParticipantIds)) {
    return true;
  }

  return affectedParticipantIds.includes(participantId);
}

/**
 * Create a lightweight store for UC-13 in-match powerup interactions.
 */
export function createMatchPowerupStore({
  activatePowerup = activateMatchPowerup,
  loadPowerups = getMatchPowerupOptions,
  resyncPowerups = resyncMatchPowerups
}: {
  activatePowerup?: typeof activateMatchPowerup;
  loadPowerups?: typeof getMatchPowerupOptions;
  resyncPowerups?: typeof resyncMatchPowerups;
} = {}) {
  let state = createInitialMatchPowerupState();
  let sessionContext: MatchSessionContext | null = null;
  let realtimeRefreshInFlight = false;
  let realtimeRefreshQueued = false;
  const listeners = new Set<(nextState: MatchPowerupState) => void>();

  function emit(nextState: MatchPowerupState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  async function refreshPowerupsAfterRealtimeEvent() {
    if (!sessionContext || !state.matchId) {
      return state;
    }

    if (realtimeRefreshInFlight) {
      realtimeRefreshQueued = true;
      return state;
    }

    realtimeRefreshInFlight = true;
    try {
      do {
        realtimeRefreshQueued = false;
        await store.load({
          matchId: state.matchId,
          session: sessionContext
        });
      } while (realtimeRefreshQueued);
    } finally {
      realtimeRefreshInFlight = false;
    }

    return state;
  }

  const store = {
    applyRealtimeEvent(event: MatchPowerupRealtimeEvent) {
      if (event.eventType === 'powerup_consumed') {
        if (
          !isRealtimeEventVisibleToParticipant({
            affectedParticipantIds: event.payload.affectedParticipantIds,
            participantId: state.participantId
          })
        ) {
          return state;
        }

        if (event.payload.stateVersion <= state.stateVersion) {
          emit({
            ...state,
            staleVersionDrops: state.staleVersionDrops + 1
          });
          return state;
        }

        emit({
          ...state,
          banner: {
            message: `Powerup consumed. Remaining uses: ${event.payload.remainingUsesAfter}.`,
            tone: 'success'
          },
          ...(event.payload.powerupId === 'list_teams'
            ? {
                listTeamsResult:
                  state.participantId &&
                  event.payload.participantId !== state.participantId
                    ? state.listTeamsResult
                    : readListTeamsResultFromState({
                        participantId: state.participantId,
                        stateSnapshot: event.payload.state
                      }) ?? state.listTeamsResult
              }
            : {}),
          lastActivationOutcome: 'consumed',
          stateVersion: event.payload.stateVersion
        });
        void refreshPowerupsAfterRealtimeEvent();
        return state;
      }

      if (event.eventType === 'powerup_consumption_rolled_back') {
        if (
          !isRealtimeEventVisibleToParticipant({
            affectedParticipantIds: event.payload.affectedParticipantIds,
            participantId: state.participantId
          })
        ) {
          return state;
        }

        if (event.payload.stateVersion <= state.stateVersion) {
          emit({
            ...state,
            staleVersionDrops: state.staleVersionDrops + 1
          });
          return state;
        }

        emit({
          ...state,
          banner: {
            message: event.payload.message,
            tone: 'error'
          },
          lastActivationOutcome: 'rolled_back_after_failure',
          stateVersion: event.payload.stateVersion
        });
        void refreshPowerupsAfterRealtimeEvent();
        return state;
      }

      if (event.eventType === 'powerup_state_applied') {
        if (
          !isRealtimeEventVisibleToParticipant({
            affectedParticipantIds: event.payload.affectedParticipantIds,
            participantId: state.participantId
          })
        ) {
          return state;
        }

        if (event.payload.stateVersion <= state.stateVersion) {
          emit({
            ...state,
            staleVersionDrops: state.staleVersionDrops + 1
          });
          return state;
        }

        emit({
          ...state,
          banner: {
            message: event.payload.effectSummary,
            tone: 'info'
          },
          ...(event.payload.triggeringPowerupId === 'list_teams'
            ? {
                listTeamsResult:
                  readListTeamsResultFromState({
                    participantId: state.participantId,
                    stateSnapshot: event.payload.state
                  }) ?? state.listTeamsResult
              }
            : {}),
          stateVersion: event.payload.stateVersion
        });
        void refreshPowerupsAfterRealtimeEvent();
        return state;
      }

      if (
        state.participantId &&
        Array.isArray(event.payload.recipientParticipantIds) &&
        !event.payload.recipientParticipantIds.includes(state.participantId)
      ) {
        return state;
      }

      emit({
        ...state,
        banner: {
          message: event.payload.message,
          tone: 'error'
        },
        lastActivationOutcome: event.payload.outcome,
        lastActivationRequestId: event.payload.activationRequestId
      });
      return state;
    },
    async activateSelectedPowerup({ matchId }: { matchId: string }) {
      if (!sessionContext) {
        emit({
          ...state,
          banner: {
            message: 'Sign in or start a guest session before activating powerups.',
            tone: 'error'
          }
        });
        return state;
      }

      const selectedPowerup = findPowerupById(state.powerups, state.selectedPowerupId);
      if (!selectedPowerup) {
        emit({
          ...state,
          banner: {
            message: 'Select a powerup before activating.',
            tone: 'error'
          }
        });
        return state;
      }

      if (selectedPowerup.requiresTarget && !state.selectedTargetParticipantId) {
        emit({
          ...state,
          banner: {
            message: 'Select a valid target before activating this powerup.',
            tone: 'error'
          }
        });
        return state;
      }

      const blockTarget =
        selectedPowerup.powerupId === 'block'
          ? parseBlockTargetSelection(state.selectedTargetParticipantId)
          : null;
      if (selectedPowerup.powerupId === 'block' && !blockTarget) {
        emit({
          ...state,
          banner: {
            message: 'Enter a team or year to block before activating this powerup.',
            tone: 'error'
          }
        });
        return state;
      }

      emit({
        ...state,
        activationInFlight: true,
        banner: null
      });

      let activationResult: Awaited<ReturnType<typeof activatePowerup>>;
      try {
        activationResult = await activatePowerup({
          matchId,
          powerupId: selectedPowerup.powerupId,
          sessionContext,
          ...(selectedPowerup.requiresTarget
            ? {
                target:
                  selectedPowerup.powerupId === 'block'
                    ? {
                        criterionType: blockTarget?.criterionType,
                        criterionValue: blockTarget?.criterionValue
                      }
                    : {
                        participantId: state.selectedTargetParticipantId
                      }
              }
            : {})
        });
      } catch {
        emit({
          ...state,
          activationInFlight: false,
          banner: {
            message: 'Unable to activate this powerup right now.',
            tone: 'error'
          }
        });
        return state;
      }

      if (activationResult.kind === 'error') {
        emit({
          ...state,
          activationInFlight: false,
          banner: {
            message: activationResult.message,
            tone: 'error'
          }
        });
        return state;
      }

      if (activationResult.kind === 'rejected') {
        emit({
          ...state,
          activationInFlight: false,
          banner: {
            message: activationResult.data.message,
            tone: 'error'
          },
          lastActivationOutcome: activationResult.data.outcome,
          lastActivationRequestId: activationResult.data.activationRequestId
        });
        return state;
      }

      if (activationResult.kind === 'consumed') {
        const listTeamsResult =
          selectedPowerup.powerupId === 'list_teams'
            ? parseListTeamsResult(activationResult.data.listTeamsResult) ?? state.listTeamsResult
            : state.listTeamsResult;

        emit({
          ...state,
          activationInFlight: false,
          banner: {
            message: activationResult.data.message,
            tone: 'success'
          },
          listTeamsResult,
          lastActivationOutcome: activationResult.data.outcome,
          lastActivationRequestId: activationResult.data.activationRequestId
        });

        await store.load({
          matchId,
          session: sessionContext
        });
        return state;
      }

      emit({
        ...state,
        activationInFlight: false,
        banner: {
          message: 'Unexpected activation response was returned by the server.',
          tone: 'error'
        }
      });
      return state;
    },
    dispose() {
      listeners.clear();
    },
    getState() {
      return state;
    },
    async load({
      matchId,
      session
    }: {
      matchId: string;
      session: MatchSessionContext | null;
    }) {
      sessionContext = session;

      if (!sessionContext) {
        emit({
          ...state,
          banner: {
            message: 'Sign in or start a guest session before loading powerups.',
            tone: 'error'
          },
          loadState: 'error',
          matchId,
          powerups: []
        });
        return state;
      }

      emit({
        ...state,
        banner: null,
        loadState: 'loading',
        matchId
      });

      let loaded: Awaited<ReturnType<typeof loadPowerups>>;
      try {
        loaded = await loadPowerups({
          matchId,
          sessionContext
        });
      } catch {
        emit({
          ...state,
          banner: {
            message: 'Unable to load in-match powerups right now.',
            tone: 'error'
          },
          loadState: 'error',
          matchId,
          powerups: []
        });
        return state;
      }

      if (loaded.kind === 'error') {
        emit({
          ...state,
          banner: {
            message: loaded.message,
            tone: 'error'
          },
          loadState: 'error',
          matchId,
          powerups: []
        });
        return state;
      }

      const selectedPowerup = findPowerupById(loaded.data.powerups, state.selectedPowerupId);
      const listTeamsResultOwnerChanged =
        (state.matchId !== null && state.matchId !== loaded.data.matchId) ||
        (state.participantId !== null && state.participantId !== loaded.data.participantId);
      const preservedTargetSelection =
        selectedPowerup?.requiresTarget &&
        ((selectedPowerup.powerupId === 'block' &&
          parseBlockTargetSelection(state.selectedTargetParticipantId) !== null) ||
          (selectedPowerup.powerupId !== 'block' && state.selectedTargetParticipantId))
          ? state.selectedTargetParticipantId
          : null;
      emit({
        ...state,
        blockTargetCatalog:
          parseBlockTargetCatalog((loaded.data as { blockTargetCatalog?: unknown }).blockTargetCatalog) ??
          state.blockTargetCatalog,
        listTeamsResult: listTeamsResultOwnerChanged ? null : state.listTeamsResult,
        loadState: 'loaded',
        matchId: loaded.data.matchId,
        matchStateAllowsPowerups: loaded.data.matchStateAllowsPowerups,
        participantId: loaded.data.participantId,
        powerups: loaded.data.powerups,
        selectedPowerupId: selectedPowerup?.powerupId ?? loaded.data.powerups[0]?.powerupId ?? null,
        selectedTargetParticipantId: preservedTargetSelection
      });
      return state;
    },
    async resync({ matchId }: { matchId: string }) {
      if (!sessionContext) {
        return state;
      }

      let result: Awaited<ReturnType<typeof resyncPowerups>>;
      try {
        result = await resyncPowerups({
          matchId,
          sessionContext
        });
      } catch {
        emit({
          ...state,
          banner: {
            message: 'Unable to resynchronize powerup state right now.',
            tone: 'error'
          }
        });
        return state;
      }

      if (result.kind === 'error') {
        emit({
          ...state,
          banner: {
            message: result.message,
            tone: 'error'
          }
        });
        return state;
      }

      emit({
        ...state,
        banner: {
          message: 'Reconnected and synchronized to the latest authoritative state.',
          tone: 'info'
        },
        listTeamsResult:
          readListTeamsResultFromState({
            participantId: state.participantId,
            stateSnapshot: result.data.state
          }) ?? state.listTeamsResult,
        stateVersion: Math.max(state.stateVersion, result.data.stateVersion)
      });
      return state;
    },
    selectPowerup(powerupId: string) {
      emit({
        ...state,
        selectedPowerupId: powerupId,
        selectedTargetParticipantId: null
      });
    },
    selectTargetParticipant(participantId: string) {
      emit({
        ...state,
        selectedTargetParticipantId: participantId
      });
    },
    subscribe(listener: (nextState: MatchPowerupState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };

  return store;
}
