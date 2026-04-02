/* Purpose: Track UC-45 submission feedback results and realtime updates on the client. */

export interface SubmissionFeedbackError {
  canonicalPlayerId?: string | null;
  conflictResolutionPolicy?: string;
  message: string;
  nextStep?: string;
  nextStepClass?: string;
  priorChainEntryId?: string;
  priorOrderIndex?: number;
  reasonCategory?: string;
  reasonCode?: string;
  tieBreakApplied?: boolean;
  wonBySubmissionId?: string | null;
}

export interface SubmissionRetryContext {
  guidanceMessage: string;
  reasonCode: string;
  retryMode: 'manual_retry_allowed';
  stateExpectation: 'match_progress_unchanged';
}

export type SubmissionValidationStatus =
  | 'accepted'
  | 'canceled'
  | 'rejected'
  | 'validation_unavailable';

export interface SubmissionFeedbackResult {
  canonicalPlayerId?: string;
  errors?: SubmissionFeedbackError[];
  retryContext?: SubmissionRetryContext;
  serverAcceptedAt?: string;
  stateChanged: boolean;
  submissionId: string;
  turnAdvanced: boolean;
  validationStatus: SubmissionValidationStatus;
}

export interface SubmissionFeedbackState {
  latestResult: SubmissionFeedbackResult | null;
  resultsBySubmissionId: Record<string, SubmissionFeedbackResult>;
}

export function createInitialSubmissionFeedbackState(): SubmissionFeedbackState {
  return {
    latestResult: null,
    resultsBySubmissionId: {}
  };
}

function reduceResult(
  state: SubmissionFeedbackState,
  result: SubmissionFeedbackResult
): SubmissionFeedbackState {
  return {
    latestResult: result,
    resultsBySubmissionId: {
      ...state.resultsBySubmissionId,
      [result.submissionId]: result
    }
  };
}

/**
 * Create a small UC-45 submission feedback state store.
 */
export function createSubmissionFeedbackStore({
  submit = async () => ({
    stateChanged: false,
    submissionId: 'submission-unavailable',
    turnAdvanced: false,
    validationStatus: 'rejected'
  })
}: {
  submit?: (matchId: string, payload: Record<string, unknown>) => Promise<SubmissionFeedbackResult>;
} = {}) {
  let state = createInitialSubmissionFeedbackState();
  const listeners = new Set<(nextState: SubmissionFeedbackState) => void>();

  function setState(nextState: SubmissionFeedbackState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    applyRealtimeResult(payload: SubmissionFeedbackResult) {
      setState(reduceResult(state, payload));
      return payload;
    },
    getState() {
      return state;
    },
    async submit(matchId: string, payload: Record<string, unknown>) {
      const result = await submit(matchId, payload);
      setState(reduceResult(state, result));
      return result;
    },
    subscribe(listener: (nextState: SubmissionFeedbackState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
