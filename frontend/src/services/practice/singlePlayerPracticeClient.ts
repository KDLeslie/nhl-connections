/* Purpose: Map UC-30 single-player practice API responses into frontend-safe result unions. */
import { getJson, postJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

export type PracticeAttemptStatus = 'abandoned' | 'active' | 'completed';
export type PracticeCompletionOutcome = 'gave_up' | 'solved';

export type PracticeNextStep =
  | 'retry_submission'
  | 'submit_new_player'
  | 'submit_recognized_player'
  | 'submit_valid_teammate';

export type PracticeReasonCategory =
  | 'dependency_unavailable'
  | 'invalid_player'
  | 'not_teammate'
  | 'repeated_player';

export type PracticeRejectedSubmissionOutcome =
  | 'rejected_dependency_unavailable'
  | 'rejected_invalid_player'
  | 'rejected_not_teammate'
  | 'rejected_repeated_player';

export interface PracticePlayer {
  displayName: string;
  playerId: string;
}

export interface PracticePlayerSearchCandidate {
  birthYear?: number;
  canonicalPlayerId: string;
  displayName: string;
  position?: string;
  seasonLabel?: string;
  teamDisplayName?: string;
}

export interface PracticeCompletionResult {
  completedAt: string;
  outcome?: PracticeCompletionOutcome;
  shortestPathLength: number;
  stepCount: number;
}

export interface PracticeAttemptState {
  chain: PracticePlayer[];
  completionResult: PracticeCompletionResult | null;
  currentPlayer: PracticePlayer;
  endPlayer: PracticePlayer;
  practiceAttemptId: string;
  startPlayer: PracticePlayer;
  status: PracticeAttemptStatus;
  stepCount: number;
}

export interface PracticeFullPathStep {
  displayName: string;
  overlapSeasonContext: string;
  playerId: string;
  sequenceIndex: number;
  teamContext: string;
}

export interface PracticeAvailableFullPathResult {
  attemptId: string;
  displayLatencyMs: number;
  endPlayer: PracticePlayer;
  fullPath: PracticeFullPathStep[];
  fullSequenceVisible: true;
  kind: 'available';
  orderIndicatorMode: 'explicit_sequence_index';
  pathStatus: 'available';
  startPlayer: PracticePlayer;
}

export interface PracticeUnavailableFullPathResult {
  attemptId: string;
  kind: 'unavailable_invalid_or_incomplete';
  message: string;
  pathStatus: 'unavailable_invalid_or_incomplete';
  showPath: false;
}

export interface PracticeTemporaryUnavailableFullPathResult {
  attemptEligibilityUnchanged: true;
  attemptId: string;
  interruptionRecoverable: true;
  kind: 'temporary_unavailable';
  message: string;
  nextStep: 'retry_manually';
  pathStatus: 'temporary_unavailable';
  retryEligible: true;
  showPath: false;
}

export type PracticeGetFullPathResult =
  | PracticeAccessDeniedResult
  | PracticeAvailableFullPathResult
  | PracticeNotFoundResult
  | PracticeTemporaryUnavailableFullPathResult
  | PracticeUnavailableFullPathResult;

export interface PracticeClosedFullPathResult {
  attemptId: string;
  kind: 'closed';
  message: string;
  pathStatus: 'closed';
  stateChanged: false;
}

export type PracticeCloseFullPathResult =
  | PracticeAccessDeniedResult
  | PracticeClosedFullPathResult
  | PracticeNotFoundResult;

export interface PracticeAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
  recoveryAction: 'relogin' | 'start_new_guest_session';
}

export interface PracticeNotFoundResult {
  errorCode: 'practice_attempt_not_found';
  kind: 'not_found';
  message: string;
}

export interface PracticeStartedResult {
  attemptState: PracticeAttemptState;
  kind: 'started';
  shortestPathLengthRevealed: false;
}

export interface PracticeGenerationFailedResult {
  automaticAttempts: number;
  kind: 'generation_failed';
  message: string;
  retryAction: 'manual_try_again';
  status: 'challenge_generation_failed';
}

export interface PracticeGenerationTimeoutResult {
  automaticAttempts: number;
  kind: 'generation_timeout';
  message: string;
  retryAction: 'manual_try_again';
  status: 'challenge_generation_timeout';
  timeoutMs: number;
}

export type PracticeStartResult =
  | PracticeAccessDeniedResult
  | PracticeGenerationFailedResult
  | PracticeGenerationTimeoutResult
  | PracticeStartedResult;

export interface PracticeLoadedStateResult {
  attemptState: PracticeAttemptState;
  kind: 'loaded';
}

export type PracticeGetStateResult =
  | PracticeAccessDeniedResult
  | PracticeLoadedStateResult
  | PracticeNotFoundResult;

export interface PracticeAcceptedSubmissionResult {
  attemptStatus: PracticeAttemptStatus;
  chain: PracticePlayer[];
  completionResult: PracticeCompletionResult | null;
  currentPlayer: PracticePlayer;
  kind: 'accepted';
  stepCount: number;
  submissionOutcome: 'accepted';
}

export interface PracticeRejectedSubmissionResult {
  kind: 'rejected';
  message: string;
  nextStep: PracticeNextStep;
  progressUnchanged: true;
  reasonCategory: PracticeReasonCategory;
  stateChanged: false;
  submissionOutcome: PracticeRejectedSubmissionOutcome;
}

export interface PracticeAttemptNotActiveResult {
  completionResult: PracticeCompletionResult | null;
  errorCode: 'practice_attempt_not_active';
  kind: 'attempt_not_active';
  message: string;
  status: PracticeAttemptStatus;
}

export type PracticeSubmitResult =
  | PracticeAcceptedSubmissionResult
  | PracticeAccessDeniedResult
  | PracticeAttemptNotActiveResult
  | PracticeNotFoundResult
  | PracticeRejectedSubmissionResult;

export interface PracticeExitedResult {
  completionShown: boolean;
  kind: 'exited';
  practiceAttemptId: string;
  status: PracticeAttemptStatus;
}

export type PracticeExitResult =
  | PracticeAccessDeniedResult
  | PracticeExitedResult
  | PracticeNotFoundResult;

export interface PracticeGivenUpResult {
  attemptState: PracticeAttemptState;
  kind: 'given_up';
}

export type PracticeGiveUpResult =
  | PracticeAccessDeniedResult
  | PracticeAttemptNotActiveResult
  | PracticeGivenUpResult
  | PracticeNotFoundResult;

interface PracticeApiPlayer {
  displayName: string;
  playerId: string;
}

interface PracticeApiFullPathStep {
  displayName: string;
  overlapSeasonContext: string;
  playerId: string;
  sequenceIndex: number;
  teamContext: string;
}

interface PracticeApiCompletionResult {
  completedAt: string;
  outcome?: PracticeCompletionOutcome;
  shortestPathLength: number;
  stepCount: number;
}

interface PracticeApiStartPayload {
  chain: PracticeApiPlayer[];
  currentPlayer: PracticeApiPlayer;
  endPlayer: PracticeApiPlayer;
  practiceAttemptId: string;
  shortestPathLengthRevealed: false;
  startPlayer: PracticeApiPlayer;
  status: PracticeAttemptStatus;
  stepCount: number;
}

interface PracticeApiStatePayload {
  chain: PracticeApiPlayer[];
  completionResult: PracticeApiCompletionResult | null;
  currentPlayer: PracticeApiPlayer;
  endPlayer: PracticeApiPlayer;
  practiceAttemptId: string;
  startPlayer: PracticeApiPlayer;
  status: PracticeAttemptStatus;
  stepCount: number;
}

interface PracticeApiAcceptedSubmissionPayload {
  attemptStatus: PracticeAttemptStatus;
  chain: PracticeApiPlayer[];
  completionResult?: PracticeApiCompletionResult;
  currentPlayer: PracticeApiPlayer;
  stepCount: number;
  submissionOutcome: 'accepted';
}

interface PracticeApiRejectedSubmissionPayload {
  message: string;
  nextStep: PracticeNextStep;
  progressUnchanged: true;
  reasonCategory: PracticeReasonCategory;
  stateChanged: false;
  submissionOutcome: PracticeRejectedSubmissionOutcome;
}

interface PracticeApiErrorPayload {
  completionResult?: PracticeApiCompletionResult | null;
  errorCode?: string;
  message?: string;
  status?: PracticeAttemptStatus;
}

interface PracticeApiExitPayload {
  completionShown: boolean;
  practiceAttemptId: string;
  status: PracticeAttemptStatus;
}

interface PracticeApiAvailableFullPathPayload {
  attemptId: string;
  displayLatencyMs: number;
  endPlayer: PracticeApiPlayer;
  fullPath: PracticeApiFullPathStep[];
  fullSequenceVisible: true;
  orderIndicatorMode: 'explicit_sequence_index';
  pathStatus: 'available';
  startPlayer: PracticeApiPlayer;
}

interface PracticeApiUnavailableFullPathPayload {
  attemptId: string;
  message: string;
  pathStatus: 'unavailable_invalid_or_incomplete';
  showPath: false;
}

interface PracticeApiTemporaryUnavailableFullPathPayload {
  attemptEligibilityUnchanged: true;
  attemptId: string;
  interruptionRecoverable: true;
  message: string;
  nextStep: 'retry_manually';
  pathStatus: 'temporary_unavailable';
  retryEligible: true;
  showPath: false;
}

interface PracticeApiClosedFullPathPayload {
  attemptId: string;
  message: string;
  pathStatus: 'closed';
  stateChanged: false;
}

function buildQueryString(query: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim().length === 0) {
      return;
    }

    searchParams.set(key, String(value));
  });

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Build the UC-30 session headers for either registered or guest practice callers.
 */
function createPracticeHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Normalize one completion snapshot from the API into the frontend result shape.
 */
function toPracticeCompletionResult(
  completionResult: PracticeApiCompletionResult | null | undefined
): PracticeCompletionResult | null {
  if (!completionResult) {
    return null;
  }

  return {
    completedAt: completionResult.completedAt,
    outcome: completionResult.outcome ?? 'solved',
    shortestPathLength: completionResult.shortestPathLength,
    stepCount: completionResult.stepCount
  };
}

/**
 * Normalize one API player payload into the shared practice-player model.
 */
function toPracticePlayer(player: PracticeApiPlayer): PracticePlayer {
  return {
    displayName: player.displayName,
    playerId: player.playerId
  };
}

/**
 * Normalize one full-path review step into the frontend-safe view shape.
 */
function toPracticeFullPathStep(step: PracticeApiFullPathStep): PracticeFullPathStep {
  return {
    displayName: step.displayName,
    overlapSeasonContext: step.overlapSeasonContext,
    playerId: step.playerId,
    sequenceIndex: step.sequenceIndex,
    teamContext: step.teamContext
  };
}

/**
 * Convert the server's current-state payload into the route's state model.
 */
function toPracticeAttemptState(payload: PracticeApiStatePayload): PracticeAttemptState {
  return {
    chain: payload.chain.map((player) => toPracticePlayer(player)),
    completionResult: toPracticeCompletionResult(payload.completionResult),
    currentPlayer: toPracticePlayer(payload.currentPlayer),
    endPlayer: toPracticePlayer(payload.endPlayer),
    practiceAttemptId: payload.practiceAttemptId,
    startPlayer: toPracticePlayer(payload.startPlayer),
    status: payload.status,
    stepCount: payload.stepCount
  };
}

/**
 * Convert one authorization failure into the shared frontend access-denied variant.
 */
function toAccessDeniedResult(
  payload: PracticeApiErrorPayload,
  sessionContext: ProfileSessionContext
): PracticeAccessDeniedResult {
  return {
    errorCode: payload.errorCode ?? 'practice_session_invalid',
    kind: 'access_denied',
    message: payload.message ?? 'Single-player practice access is currently unavailable.',
    recoveryAction:
      sessionContext.playerType === 'registered_user' ? 'relogin' : 'start_new_guest_session'
  };
}

/**
 * Start one single-player practice challenge for the active session.
 */
export async function startSinglePlayerPractice(
  sessionContext: ProfileSessionContext
): Promise<PracticeStartResult> {
  const response = await postJson<Record<string, unknown>>(
    '/api/practice/single-player/start',
    {},
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 201) {
    const payload = response.data as unknown as PracticeApiStartPayload;
    return {
      attemptState: {
        chain: payload.chain.map((player) => toPracticePlayer(player)),
        completionResult: null,
        currentPlayer: toPracticePlayer(payload.currentPlayer),
        endPlayer: toPracticePlayer(payload.endPlayer),
        practiceAttemptId: payload.practiceAttemptId,
        startPlayer: toPracticePlayer(payload.startPlayer),
        status: payload.status,
        stepCount: payload.stepCount
      },
      kind: 'started',
      shortestPathLengthRevealed: payload.shortestPathLengthRevealed
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as PracticeGenerationFailedResult),
      kind: 'generation_failed'
    };
  }

  if (response.status === 504) {
    return {
      ...(response.data as unknown as PracticeGenerationTimeoutResult),
      kind: 'generation_timeout'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice start response received from the server.');
}

/**
 * Load the current single-player practice attempt state for the active session.
 */
export async function getSinglePlayerPracticeState(
  practiceAttemptId: string,
  sessionContext: ProfileSessionContext
): Promise<PracticeGetStateResult> {
  const response = await getJson<Record<string, unknown>>(
    `/api/practice/single-player/${encodeURIComponent(practiceAttemptId)}`,
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      attemptState: toPracticeAttemptState(response.data as unknown as PracticeApiStatePayload),
      kind: 'loaded'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice state response received from the server.');
}

/**
 * Read the UC-33 full connection path review payload for one completed practice attempt.
 */
export async function getSinglePlayerPracticeFullPath(
  practiceAttemptId: string,
  sessionContext: ProfileSessionContext
): Promise<PracticeGetFullPathResult> {
  const response = await getJson<Record<string, unknown>>(
    `/api/practice/single-player/attempts/${encodeURIComponent(practiceAttemptId)}/full-path`,
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    const payload = response.data as unknown as PracticeApiAvailableFullPathPayload;
    return {
      attemptId: payload.attemptId,
      displayLatencyMs: payload.displayLatencyMs,
      endPlayer: toPracticePlayer(payload.endPlayer),
      fullPath: payload.fullPath.map((step) => toPracticeFullPathStep(step)),
      fullSequenceVisible: payload.fullSequenceVisible,
      kind: 'available',
      orderIndicatorMode: payload.orderIndicatorMode,
      pathStatus: payload.pathStatus,
      startPlayer: toPracticePlayer(payload.startPlayer)
    };
  }

  if (response.status === 409) {
    return {
      ...(response.data as unknown as PracticeApiUnavailableFullPathPayload),
      kind: 'unavailable_invalid_or_incomplete'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as PracticeApiTemporaryUnavailableFullPathPayload),
      kind: 'temporary_unavailable'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice full-path response received from the server.');
}

/**
 * Search player suggestions for the current single-player practice attempt.
 */
export async function searchSinglePlayerPracticePlayers(
  practiceAttemptId: string,
  query: string,
  sessionContext: ProfileSessionContext,
  options: { limit?: number } = {}
): Promise<PracticePlayerSearchCandidate[]> {
  const response = await getJson<{ candidates: PracticePlayerSearchCandidate[] }>(
    `/api/practice/single-player/${encodeURIComponent(practiceAttemptId)}/player-search${buildQueryString({
      limit: options.limit,
      q: query
    })}`,
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    return Array.isArray(response.data.candidates) ? response.data.candidates : [];
  }

  throw new Error('Unexpected single-player practice player search response received from the server.');
}

/**
 * Submit one teammate connection guess for the active practice attempt.
 */
export async function submitSinglePlayerConnection({
  practiceAttemptId,
  sessionContext,
  submittedCanonicalPlayerId,
  submittedPlayerText
}: {
  practiceAttemptId: string;
  sessionContext: ProfileSessionContext;
  submittedCanonicalPlayerId?: string;
  submittedPlayerText: string;
}): Promise<PracticeSubmitResult> {
  const response = await postJson<Record<string, unknown>>(
    `/api/practice/single-player/${encodeURIComponent(practiceAttemptId)}/submissions`,
    {
      ...(submittedCanonicalPlayerId
        ? {
            submittedCanonicalPlayerId
          }
        : {}),
      submittedPlayerText
    },
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200 && response.data.submissionOutcome === 'accepted') {
    const payload = response.data as unknown as PracticeApiAcceptedSubmissionPayload;
    return {
      attemptStatus: payload.attemptStatus,
      chain: payload.chain.map((player) => toPracticePlayer(player)),
      completionResult: toPracticeCompletionResult(payload.completionResult),
      currentPlayer: toPracticePlayer(payload.currentPlayer),
      kind: 'accepted',
      stepCount: payload.stepCount,
      submissionOutcome: 'accepted'
    };
  }

  if (
    (response.status === 400 ||
      response.status === 409 ||
      response.status === 422 ||
      response.status === 503) &&
    typeof response.data.submissionOutcome === 'string'
  ) {
    return {
      ...(response.data as unknown as PracticeApiRejectedSubmissionPayload),
      kind: 'rejected'
    };
  }

  if (response.status === 409 && response.data.errorCode === 'practice_attempt_not_active') {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      completionResult: toPracticeCompletionResult(payload.completionResult),
      errorCode: 'practice_attempt_not_active',
      kind: 'attempt_not_active',
      message: payload.message ?? 'This practice attempt is no longer active.',
      status: payload.status ?? 'completed'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice submission response received from the server.');
}

/**
 * Exit one single-player practice attempt for the active session.
 */
export async function exitSinglePlayerPractice({
  practiceAttemptId,
  sessionContext
}: {
  practiceAttemptId: string;
  sessionContext: ProfileSessionContext;
}): Promise<PracticeExitResult> {
  const response = await postJson<Record<string, unknown>>(
    `/api/practice/single-player/${encodeURIComponent(practiceAttemptId)}/exit`,
    {},
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...(response.data as unknown as PracticeApiExitPayload),
      kind: 'exited'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice exit response received from the server.');
}

/**
 * Give up one active single-player practice attempt and enter optimal-solution review.
 */
export async function giveUpSinglePlayerPractice({
  practiceAttemptId,
  sessionContext
}: {
  practiceAttemptId: string;
  sessionContext: ProfileSessionContext;
}): Promise<PracticeGiveUpResult> {
  const response = await postJson<Record<string, unknown>>(
    `/api/practice/single-player/${encodeURIComponent(practiceAttemptId)}/give-up`,
    {},
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      attemptState: toPracticeAttemptState(response.data as unknown as PracticeApiStatePayload),
      kind: 'given_up'
    };
  }

  if (response.status === 409 && response.data.errorCode === 'practice_attempt_not_active') {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      completionResult: toPracticeCompletionResult(payload.completionResult),
      errorCode: 'practice_attempt_not_active',
      kind: 'attempt_not_active',
      message: payload.message ?? 'This practice attempt is no longer active.',
      status: payload.status ?? 'completed'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error('Unexpected single-player practice give-up response received from the server.');
}

/**
 * Close the UC-33 full connection path review flow for one completed practice attempt.
 */
export async function closeSinglePlayerPracticeFullPath(
  practiceAttemptId: string,
  sessionContext: ProfileSessionContext
): Promise<PracticeCloseFullPathResult> {
  const response = await postJson<Record<string, unknown>>(
    `/api/practice/single-player/attempts/${encodeURIComponent(practiceAttemptId)}/full-path/close`,
    {},
    createPracticeHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...(response.data as unknown as PracticeApiClosedFullPathPayload),
      kind: 'closed'
    };
  }

  if (response.status === 404) {
    const payload = response.data as PracticeApiErrorPayload;
    return {
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: payload.message ?? 'That practice attempt is no longer available.'
    };
  }

  if (response.status === 401 || response.status === 403) {
    return toAccessDeniedResult(response.data as PracticeApiErrorPayload, sessionContext);
  }

  throw new Error(
    'Unexpected single-player practice full-path close response received from the server.'
  );
}
