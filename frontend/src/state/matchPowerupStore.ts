/* Purpose: Manage UC-13/UC-14 in-match powerup UI state, activation outcomes, realtime sequencing, and reconnect resync. */
import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  activateMatchPowerup,
  getMatchPowerupOptions,
  resyncMatchPowerups
} from '../services/matchPowerupService';
import type {
  MatchPowerupActivationOutcome,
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
  const listeners = new Set<(nextState: MatchPowerupState) => void>();

  function emit(nextState: MatchPowerupState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  const store = {
    applyRealtimeEvent(event: MatchPowerupRealtimeEvent) {
      if (event.eventType === 'powerup_consumed') {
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
          lastActivationOutcome: 'consumed',
          stateVersion: event.payload.stateVersion
        });
        return state;
      }

      if (event.eventType === 'powerup_consumption_rolled_back') {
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
        return state;
      }

      if (event.eventType === 'powerup_state_applied') {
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
          stateVersion: event.payload.stateVersion
        });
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
                target: {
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
        emit({
          ...state,
          activationInFlight: false,
          banner: {
            message: activationResult.data.message,
            tone: 'success'
          },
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
      emit({
        ...state,
        loadState: 'loaded',
        matchId: loaded.data.matchId,
        matchStateAllowsPowerups: loaded.data.matchStateAllowsPowerups,
        participantId: loaded.data.participantId,
        powerups: loaded.data.powerups,
        selectedPowerupId: selectedPowerup?.powerupId ?? loaded.data.powerups[0]?.powerupId ?? null,
        selectedTargetParticipantId: null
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
