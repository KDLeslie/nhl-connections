/* Purpose: Track UC-26 post-match rating outcome state for match results views. */
import {
  getMatchRatingOutcome,
  type MatchRatingOutcomeResult,
  type MatchRatingPendingReason,
  type MatchRatingPolicyLabel
} from '../../services/competitiveRating/matchRatingOutcomeApiClient';
import type { ProfileSessionContext } from '../../services/profileApiClient';

export type MatchRatingOutcomeViewState =
  | 'access_denied'
  | 'error'
  | 'finalized'
  | 'idle'
  | 'loading'
  | 'not_found'
  | 'pending'
  | 'under_adjudication';

export interface MatchRatingOutcomeState {
  lastRetrievedAt: string | null;
  matchId: string | null;
  message: string | null;
  messageCode: 'NONE' | 'RATING_PENDING' | 'RATING_UNDER_REVIEW' | null;
  pendingReason: MatchRatingPendingReason | null;
  policyLabel: MatchRatingPolicyLabel | null;
  ratingDelta: number | null;
  status: MatchRatingOutcomeViewState;
  updatedEloRating: number | null;
  visibleScope: 'self_only' | null;
}

/**
 * Build the default post-match rating outcome state.
 */
export function createInitialMatchRatingOutcomeState(): MatchRatingOutcomeState {
  return {
    lastRetrievedAt: null,
    matchId: null,
    message: null,
    messageCode: null,
    pendingReason: null,
    policyLabel: null,
    ratingDelta: null,
    status: 'idle',
    updatedEloRating: null,
    visibleScope: null
  };
}

function resolveMessage(result: MatchRatingOutcomeResult): string | null {
  if (result.kind === 'finalized') {
    return null;
  }

  if (result.kind === 'pending') {
    if (result.pendingReason === 'processing_not_started') {
      return 'Your rating update is queued and will appear once processing starts.';
    }
    if (result.pendingReason === 'missing_rating_state') {
      return 'Rating update is on hold until all participant ratings are available.';
    }
    if (result.pendingReason === 'persistence_retry') {
      return 'Your rating update is pending while we retry storing the result.';
    }
    return 'Your rating update is pending.';
  }

  if (result.kind === 'under_adjudication') {
    return 'This match result is under review. Ratings will update once review completes.';
  }

  if (result.kind === 'access_denied' || result.kind === 'not_found') {
    return result.message;
  }

  return 'Match rating outcome could not be loaded.';
}

function mapResultToState({
  result,
  matchId,
  previousState
}: {
  result: MatchRatingOutcomeResult;
  matchId: string;
  previousState: MatchRatingOutcomeState;
}): MatchRatingOutcomeState {
  const message = resolveMessage(result);
  const nextState: MatchRatingOutcomeState = {
    ...previousState,
    lastRetrievedAt: new Date().toISOString(),
    matchId,
    message,
    messageCode: null,
    pendingReason: null,
    policyLabel: null,
    ratingDelta: null,
    updatedEloRating: null,
    visibleScope: null
  };

  if (result.kind === 'finalized') {
    return {
      ...nextState,
      messageCode: result.messageCode,
      pendingReason: result.pendingReason,
      policyLabel: result.policyLabel,
      ratingDelta: result.ratingDelta,
      status: 'finalized',
      updatedEloRating: result.updatedEloRating,
      visibleScope: result.visibleScope
    };
  }

  if (result.kind === 'pending') {
    return {
      ...nextState,
      messageCode: result.messageCode,
      pendingReason: result.pendingReason,
      policyLabel: result.policyLabel,
      status: 'pending',
      visibleScope: result.visibleScope
    };
  }

  if (result.kind === 'under_adjudication') {
    return {
      ...nextState,
      messageCode: result.messageCode,
      pendingReason: result.pendingReason,
      policyLabel: result.policyLabel,
      status: 'under_adjudication',
      visibleScope: result.visibleScope
    };
  }

  if (result.kind === 'access_denied') {
    return {
      ...nextState,
      status: 'access_denied'
    };
  }

  if (result.kind === 'not_found') {
    return {
      ...nextState,
      status: 'not_found'
    };
  }

  return {
    ...nextState,
    status: 'error'
  };
}

/**
 * Create a state container for post-match rating outcomes.
 */
export function createMatchRatingOutcomeStore({
  load = getMatchRatingOutcome
}: {
  load?: (params: {
    matchId: string;
    sessionContext: ProfileSessionContext;
  }) => Promise<MatchRatingOutcomeResult>;
} = {}) {
  let state = createInitialMatchRatingOutcomeState();
  const listeners = new Set<(nextState: MatchRatingOutcomeState) => void>();

  function setState(nextState: MatchRatingOutcomeState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    getState() {
      return state;
    },
    subscribe(listener: (nextState: MatchRatingOutcomeState) => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async loadOutcome({
      matchId,
      sessionContext
    }: {
      matchId: string;
      sessionContext: ProfileSessionContext;
    }) {
      setState({
        ...state,
        matchId,
        message: null,
        status: 'loading'
      });

      try {
        const result = await load({
          matchId,
          sessionContext
        });
        const nextState = mapResultToState({
          matchId,
          previousState: state,
          result
        });
        setState(nextState);
        return nextState;
      } catch {
        const nextState: MatchRatingOutcomeState = {
          ...state,
          matchId,
          message: 'Match rating outcome could not be loaded.',
          status: 'error'
        };
        setState(nextState);
        return nextState;
      }
    }
  };
}
