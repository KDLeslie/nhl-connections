/* Purpose: Track authoritative UC-35 validation results and evidence-review panel state on the client. */
import {
  getValidationEvidenceReference,
  mapRealtimeValidationEvent,
  submitConnectionValidation,
  type ConnectionSubmissionPayload,
  type ConnectionValidationResult,
  type EvidenceSessionContext,
  type MatchSessionContext,
  type ValidationEvidenceReference,
  type ValidationEvidenceReferenceResult,
  type ValidationRealtimeEvent
} from '../services/connectionValidationApi';

export interface ConnectionValidationPanelState {
  errorMessage: string | null;
  evidence: ValidationEvidenceReference | null;
  isLoading: boolean;
  isOpen: boolean;
  submissionId: string | null;
}

export interface ConnectionValidationState {
  evidencePanel: ConnectionValidationPanelState;
  latestResult: ConnectionValidationResult | null;
  resultsBySubmissionId: Record<string, ConnectionValidationResult>;
}

export function createInitialConnectionValidationState(): ConnectionValidationState {
  return {
    evidencePanel: {
      errorMessage: null,
      evidence: null,
      isLoading: false,
      isOpen: false,
      submissionId: null
    },
    latestResult: null,
    resultsBySubmissionId: {}
  };
}

function reduceResult(
  state: ConnectionValidationState,
  result: ConnectionValidationResult
): ConnectionValidationState {
  return {
    ...state,
    latestResult: result,
    resultsBySubmissionId: {
      ...state.resultsBySubmissionId,
      [result.submissionId]: result
    }
  };
}

/**
 * Create a tiny UC-35 state container for authoritative validation results.
 */
export function createConnectionValidationStore({
  loadEvidenceReference = getValidationEvidenceReference,
  submitConnection = submitConnectionValidation
}: {
  loadEvidenceReference?: (
    matchId: string,
    submissionId: string,
    sessionContext: EvidenceSessionContext
  ) => Promise<ValidationEvidenceReferenceResult>;
  submitConnection?: (
    matchId: string,
    payload: ConnectionSubmissionPayload,
    sessionContext: MatchSessionContext
  ) => Promise<ConnectionValidationResult>;
} = {}) {
  let state = createInitialConnectionValidationState();
  const listeners = new Set<(nextState: ConnectionValidationState) => void>();

  function setState(nextState: ConnectionValidationState) {
    state = nextState;
    listeners.forEach((listener) => listener(state));
  }

  return {
    applyRealtimeResult(payload: ValidationRealtimeEvent) {
      const result = mapRealtimeValidationEvent(payload);
      setState(reduceResult(state, result));
      return result;
    },
    closeEvidencePanel() {
      setState({
        ...state,
        evidencePanel: {
          errorMessage: null,
          evidence: null,
          isLoading: false,
          isOpen: false,
          submissionId: null
        }
      });
    },
    getState() {
      return state;
    },
    async openEvidencePanel(
      matchId: string,
      submissionId: string,
      sessionContext: EvidenceSessionContext
    ) {
      setState({
        ...state,
        evidencePanel: {
          errorMessage: null,
          evidence: null,
          isLoading: true,
          isOpen: true,
          submissionId
        }
      });

      const result = await loadEvidenceReference(matchId, submissionId, sessionContext);

      if (result.kind === 'evidence_reference') {
        setState({
          ...state,
          evidencePanel: {
            errorMessage: null,
            evidence: result,
            isLoading: false,
            isOpen: true,
            submissionId
          }
        });
        return result;
      }

      setState({
        ...state,
        evidencePanel: {
          errorMessage: result.message,
          evidence: null,
          isLoading: false,
          isOpen: true,
          submissionId
        }
      });
      return result;
    },
    async submit(
      matchId: string,
      payload: ConnectionSubmissionPayload,
      sessionContext: MatchSessionContext
    ) {
      const result = await submitConnection(matchId, payload, sessionContext);
      setState(reduceResult(state, result));
      return result;
    },
    subscribe(listener: (nextState: ConnectionValidationState) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
