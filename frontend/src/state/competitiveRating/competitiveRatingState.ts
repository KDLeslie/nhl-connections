/* Purpose: Track UC-025 competitive-rating availability across profile, queue, and match contexts. */
import {
  ensureCompetitiveRating,
  getCurrentCompetitiveRating,
  type CompetitiveRatingContext,
  type CompetitiveRatingEnsureResult,
  type CompetitiveRatingReadResult
} from '../../services/competitiveRating/competitiveRatingApiClient';
import type { ProfileSessionContext } from '../../services/profileApiClient';

export type CompetitiveRatingViewState =
  | 'access_denied'
  | 'available'
  | 'guest_restricted'
  | 'idle'
  | 'loading'
  | 'not_initialized'
  | 'temporary_unavailable';

export interface CompetitiveRatingState {
  context: CompetitiveRatingContext;
  contextAccessAllowed: boolean;
  eloRating: number | null;
  ensureStatus: 'baseline_created' | 'existing_rating' | null;
  initializedAt: string | null;
  lastRetrievedAt: string | null;
  message: string | null;
  messageCode: 'ACCOUNT_REQUIRED' | 'NONE' | 'RANKING_TEMPORARILY_UNAVAILABLE' | null;
  rankedEntryBlocked: boolean;
  reason: 'existing_record_invalid' | 'storage_unavailable' | null;
  status: CompetitiveRatingViewState;
}

/**
 * Return true when the context controls ranked-entry gating.
 * @param {CompetitiveRatingContext} context
 */
function isRankedEntryContext(context: CompetitiveRatingContext) {
  return context === 'ranked_queue' || context === 'ranked_match';
}

/**
 * Build the initial UI state for competitive-rating surfaces.
 */
export function createInitialCompetitiveRatingState(): CompetitiveRatingState {
  return {
    context: 'competitive_profile',
    contextAccessAllowed: true,
    eloRating: null,
    ensureStatus: null,
    initializedAt: null,
    lastRetrievedAt: null,
    message: null,
    messageCode: null,
    rankedEntryBlocked: false,
    reason: null,
    status: 'idle'
  };
}

/**
 * Create a lightweight state container for competitive-rating page flows.
 */
export function createCompetitiveRatingStore({
  ensure = ensureCompetitiveRating,
  read = getCurrentCompetitiveRating
}: {
  ensure?: (
    context: CompetitiveRatingContext,
    sessionContext: ProfileSessionContext
  ) => Promise<CompetitiveRatingEnsureResult>;
  read?: (sessionContext: ProfileSessionContext) => Promise<CompetitiveRatingReadResult>;
} = {}) {
  let state = createInitialCompetitiveRatingState();
  const listeners = new Set<(nextState: CompetitiveRatingState) => void>();

  function setState(nextState: CompetitiveRatingState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    getState() {
      return state;
    },
    async loadForContext(context: CompetitiveRatingContext, sessionContext: ProfileSessionContext | null) {
      if (!sessionContext) {
        const deniedState: CompetitiveRatingState = {
          ...state,
          context,
          contextAccessAllowed: false,
          message: 'Log in or create an account to load competitive rating data.',
          rankedEntryBlocked: isRankedEntryContext(context),
          status: 'access_denied'
        };
        setState(deniedState);
        return deniedState;
      }

      setState({
        ...state,
        context,
        message: null,
        rankedEntryBlocked: false,
        status: 'loading'
      });

      try {
        const ensured = await ensure(context, sessionContext);

        if (ensured.kind === 'available') {
          let availableState: CompetitiveRatingState = {
            ...state,
            context,
            contextAccessAllowed: true,
            eloRating: ensured.eloRating,
            ensureStatus: ensured.status,
            initializedAt: ensured.initializedAt,
            message: null,
            messageCode: ensured.messageCode,
            rankedEntryBlocked: false,
            reason: null,
            status: 'available'
          };

          if (sessionContext.playerType === 'registered_user') {
            const readResult = await read(sessionContext);

            if (readResult.kind === 'available') {
              availableState = {
                ...availableState,
                eloRating: readResult.eloRating,
                initializedAt: readResult.initializedAt,
                lastRetrievedAt: readResult.lastRetrievedAt,
                status: 'available'
              };
            }

            if (readResult.kind === 'temporary_unavailable') {
              availableState = {
                ...availableState,
                contextAccessAllowed: context === 'competitive_profile',
                message: readResult.message,
                messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
                rankedEntryBlocked: isRankedEntryContext(context),
                reason: readResult.reason,
                status: 'temporary_unavailable'
              };
            }

            if (readResult.kind === 'not_initialized') {
              availableState = {
                ...availableState,
                message: readResult.message,
                messageCode: null,
                rankedEntryBlocked: isRankedEntryContext(context),
                status: 'not_initialized'
              };
            }

            if (readResult.kind === 'access_denied') {
              availableState = {
                ...availableState,
                contextAccessAllowed: false,
                message: readResult.message,
                messageCode: null,
                rankedEntryBlocked: isRankedEntryContext(context),
                status: 'access_denied'
              };
            }
          }

          setState(availableState);
          return availableState;
        }

        if (ensured.kind === 'temporary_unavailable') {
          const unavailableState: CompetitiveRatingState = {
            ...state,
            context,
            contextAccessAllowed: ensured.contextAccessAllowed,
            message: ensured.message,
            messageCode: ensured.messageCode,
            rankedEntryBlocked: ensured.rankedEntryBlocked,
            reason: ensured.reason,
            status: 'temporary_unavailable'
          };
          setState(unavailableState);
          return unavailableState;
        }

        if (ensured.kind === 'guest_restricted') {
          const guestRestrictedState: CompetitiveRatingState = {
            ...state,
            context,
            contextAccessAllowed: false,
            message: ensured.message,
            messageCode: ensured.messageCode,
            rankedEntryBlocked: isRankedEntryContext(context),
            status: 'guest_restricted'
          };
          setState(guestRestrictedState);
          return guestRestrictedState;
        }

        const deniedState: CompetitiveRatingState = {
          ...state,
          context,
          contextAccessAllowed: false,
          message: ensured.message,
          messageCode: null,
          rankedEntryBlocked: isRankedEntryContext(context),
          status: 'access_denied'
        };
        setState(deniedState);
        return deniedState;
      } catch {
        const failedState: CompetitiveRatingState = {
          ...state,
          context,
          contextAccessAllowed: false,
          message: 'Competitive rating could not be loaded right now.',
          messageCode: null,
          rankedEntryBlocked: isRankedEntryContext(context),
          status: 'access_denied'
        };
        setState(failedState);
        return failedState;
      }
    },
    subscribe(listener: (nextState: CompetitiveRatingState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
