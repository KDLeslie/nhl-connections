/* Purpose: Orchestrate single-player practice startup, submissions, completion, and exit flows. */
import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlayerSearchSuggestions } from '../../components/player-search/PlayerSearchSuggestions';
import {
  filterCachedCandidates,
  findExactCandidateMatch,
  normalizeSearchInput
} from '../../components/player-search/playerSearchPresentation';
import { CompletionResultPanel } from '../../components/practice/CompletionResultPanel/CompletionResultPanel';
import { SubmissionErrorBanner } from '../../components/practice/SubmissionErrorBanner/SubmissionErrorBanner';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import {
  closeSinglePlayerPracticeFullPath as closeSinglePlayerPracticeFullPathRequest,
  exitSinglePlayerPractice as exitSinglePlayerPracticeRequest,
  giveUpSinglePlayerPractice as giveUpSinglePlayerPracticeRequest,
  getSinglePlayerPracticeFullPath as getSinglePlayerPracticeFullPathRequest,
  getSinglePlayerPracticeState as getSinglePlayerPracticeStateRequest,
  searchSinglePlayerPracticePlayers as searchSinglePlayerPracticePlayersRequest,
  startSinglePlayerPractice as startSinglePlayerPracticeRequest,
  submitSinglePlayerConnection as submitSinglePlayerConnectionRequest,
  type PracticeAccessDeniedResult,
  type PracticeAvailableFullPathResult,
  type PracticeAttemptState,
  type PracticeGenerationFailedResult,
  type PracticeGenerationTimeoutResult,
  type PracticeNotFoundResult,
  type PracticePlayerSearchCandidate,
  type PracticeRejectedSubmissionResult,
  type PracticeGiveUpResult,
  type PracticeTemporaryUnavailableFullPathResult,
  type PracticeUnavailableFullPathResult,
} from '../../services/practice/singlePlayerPracticeClient';
import { SinglePlayerPracticeStartPage } from './SinglePlayerPracticeStartPage';

type PracticeLoadFailure =
  | PracticeAccessDeniedResult
  | PracticeGenerationFailedResult
  | PracticeGenerationTimeoutResult
  | PracticeNotFoundResult;

type PracticeVisibleFullPathResult =
  | PracticeAvailableFullPathResult
  | PracticeTemporaryUnavailableFullPathResult
  | PracticeUnavailableFullPathResult;

type PracticeFullPathViewState =
  | { kind: 'hidden' }
  | { kind: 'loading' }
  | { kind: 'visible', result: PracticeVisibleFullPathResult };

export interface SinglePlayerPracticePageProps {
  closePracticeFullPath?: typeof closeSinglePlayerPracticeFullPathRequest;
  exitPractice?: typeof exitSinglePlayerPracticeRequest;
  giveUpPractice?: typeof giveUpSinglePlayerPracticeRequest;
  getPracticeFullPath?: typeof getSinglePlayerPracticeFullPathRequest;
  getPracticeState?: typeof getSinglePlayerPracticeStateRequest;
  initialPracticeAttemptId?: string | null;
  onActiveExit?: () => void;
  onContinueAsGuest?: () => void;
  onContinueAsRegistered?: () => void;
  onPracticeAttemptChange?: (practiceAttemptId: string | null) => void;
  searchPlayers?: typeof searchSinglePlayerPracticePlayersRequest;
  sessionContext?: ProfileSessionContext | null;
  startPractice?: typeof startSinglePlayerPracticeRequest;
  submitConnection?: typeof submitSinglePlayerConnectionRequest;
}

/**
 * Derive a stable session signature for startup and restore initialization tracking.
 */
function createSessionSignature(sessionContext: ProfileSessionContext | null) {
  if (!sessionContext) {
    return 'none';
  }

  return sessionContext.playerType === 'registered_user'
    ? `registered:${sessionContext.sessionId}`
    : `guest:${sessionContext.guestSessionId}`;
}

/**
 * Choose the retry button copy that matches the current startup or restore failure.
 */
function nextRetryLabel(failure: PracticeLoadFailure | null) {
  return failure?.kind === 'not_found' ? 'Start New Challenge' : 'Try Again';
}

function createGenericTemporaryFullPathResult(
  practiceAttemptId: string
): PracticeTemporaryUnavailableFullPathResult {
  return {
    attemptEligibilityUnchanged: true,
    attemptId: practiceAttemptId,
    interruptionRecoverable: true,
    kind: 'temporary_unavailable',
    message: 'The optimal solution is temporarily unavailable. Please retry.',
    nextStep: 'retry_manually',
    pathStatus: 'temporary_unavailable',
    retryEligible: true,
    showPath: false
  };
}

const MIN_SEARCH_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 70;
const SEARCH_CACHE_MAX_ENTRIES = 30;

/**
 * Render the session-scoped single-player practice route.
 */
export function SinglePlayerPracticePage({
  closePracticeFullPath = closeSinglePlayerPracticeFullPathRequest,
  exitPractice = exitSinglePlayerPracticeRequest,
  giveUpPractice = giveUpSinglePlayerPracticeRequest,
  getPracticeFullPath = getSinglePlayerPracticeFullPathRequest,
  getPracticeState = getSinglePlayerPracticeStateRequest,
  initialPracticeAttemptId = null,
  onActiveExit,
  onContinueAsGuest,
  onContinueAsRegistered,
  onPracticeAttemptChange,
  searchPlayers = searchSinglePlayerPracticePlayersRequest,
  sessionContext = null,
  startPractice = startSinglePlayerPracticeRequest,
  submitConnection = submitSinglePlayerConnectionRequest
}: SinglePlayerPracticePageProps) {
  const [attemptState, setAttemptState] = useState<PracticeAttemptState | null>(null);
  const [isExiting, setIsExiting] = useState(false);
  const [isGivingUp, setIsGivingUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadFailure, setLoadFailure] = useState<PracticeLoadFailure | null>(null);
  const [loadPhase, setLoadPhase] = useState<'restoring' | 'starting' | null>(null);
  const [fullPathView, setFullPathView] = useState<PracticeFullPathViewState>({
    kind: 'hidden'
  });
  const [searchResults, setSearchResults] = useState<PracticePlayerSearchCandidate[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<PracticeRejectedSubmissionResult | null>(
    null
  );
  const [submittedPlayerText, setSubmittedPlayerText] = useState('');
  const latestFullPathRequestIdRef = useRef(0);
  const initializationKeyRef = useRef<string | null>(null);
  const latestSearchRequestIdRef = useRef(0);
  const searchCacheRef = useRef(new Map<string, PracticePlayerSearchCandidate[]>());
  const submissionFormRef = useRef<HTMLFormElement | null>(null);
  const sessionSignature = useMemo(() => createSessionSignature(sessionContext), [sessionContext]);
  const activeAttemptId = attemptState?.practiceAttemptId ?? null;
  const isAttemptActive = attemptState?.status === 'active';
  const isAttemptCompleted = attemptState?.status === 'completed';
  const isAttemptAbandoned = attemptState?.status === 'abandoned';
  const isFullPathLoading = fullPathView.kind === 'loading';
  const fullPathResult = fullPathView.kind === 'visible' ? fullPathView.result : null;

  const handleStartPractice = useCallback(async () => {
    /* v8 ignore next 3 -- this callback is only invoked from session-bound paths */
    if (!sessionContext) {
      return;
    }

    setLoadPhase('starting');
    setLoadFailure(null);
    setSubmissionError(null);
    setStatusMessage(null);

    try {
      const result = await startPractice(sessionContext);

      startTransition(() => {
        setLoadPhase(null);
        if (result.kind !== 'started') {
          setAttemptState(null);
          setLoadFailure(result);
          return;
        }

        const startedAttempt = result.attemptState;
        initializationKeyRef.current = `${sessionSignature}:${startedAttempt.practiceAttemptId}`;
        setAttemptState(startedAttempt);
        searchCacheRef.current.clear();
        latestSearchRequestIdRef.current = 0;
        setSearchResults([]);
        setSubmittedPlayerText('');
        setStatusMessage('Practice challenge ready. Submit a teammate connection to begin.');
      });

      if (result.kind === 'started') {
        onPracticeAttemptChange?.(result.attemptState.practiceAttemptId);
      }
    } catch {
      startTransition(() => {
        setLoadPhase(null);
        setLoadFailure({
          automaticAttempts: 3,
          kind: 'generation_failed',
          message: 'Single-player practice could not be started right now. Please try again.',
          retryAction: 'manual_try_again',
          status: 'challenge_generation_failed'
        });
      });
    }
  }, [onPracticeAttemptChange, sessionContext, sessionSignature, startPractice]);

  const handleRestorePractice = useCallback(async (practiceAttemptId: string) => {
    /* v8 ignore next 3 -- restore is only scheduled after the session guard in the parent effect */
    if (!sessionContext) {
      return;
    }

    setLoadPhase('restoring');
    setLoadFailure(null);
    setSubmissionError(null);
    setStatusMessage(null);

    try {
      const result = await getPracticeState(practiceAttemptId, sessionContext);

      startTransition(() => {
        setLoadPhase(null);
        if (result.kind === 'loaded') {
          searchCacheRef.current.clear();
          latestSearchRequestIdRef.current = 0;
          setSearchResults([]);
          setAttemptState(result.attemptState);
          return;
        }

        setAttemptState(null);
        setLoadFailure(result);
      });

      if (result.kind === 'not_found') {
        onPracticeAttemptChange?.(null);
      }
    } catch {
      startTransition(() => {
        setLoadPhase(null);
        setLoadFailure({
          errorCode: 'practice_attempt_not_found',
          kind: 'not_found',
          message: 'That practice attempt could not be restored. Start a new challenge instead.'
        });
      });
      onPracticeAttemptChange?.(null);
    }
  }, [getPracticeState, onPracticeAttemptChange, sessionContext]);

  useEffect(() => {
    if (!sessionContext) {
      initializationKeyRef.current = null;
      latestFullPathRequestIdRef.current += 1;
      startTransition(() => {
        setAttemptState(null);
        setFullPathView({
          kind: 'hidden'
        });
        setLoadFailure(null);
        setLoadPhase(null);
        setSearchResults([]);
        setStatusMessage(null);
        setSubmissionError(null);
        setSubmittedPlayerText('');
      });
      return;
    }

    const nextInitializationKey = `${sessionSignature}:${initialPracticeAttemptId ?? 'new'}`;
    if (initializationKeyRef.current === nextInitializationKey) {
      return;
    }

    if (!initialPracticeAttemptId && activeAttemptId) {
      return;
    }

    initializationKeyRef.current = nextInitializationKey;
    if (initialPracticeAttemptId) {
      void handleRestorePractice(initialPracticeAttemptId);
      return;
    }

    void handleStartPractice();
  }, [
    activeAttemptId,
    handleRestorePractice,
    handleStartPractice,
    initialPracticeAttemptId,
    sessionContext,
    sessionSignature
  ]);

  useEffect(() => {
    latestFullPathRequestIdRef.current += 1;
    setFullPathView({
      kind: 'hidden'
    });
  }, [attemptState?.practiceAttemptId, sessionSignature]);

  function resolveCanonicalCandidateIdFromText(submittedText: string) {
    const exactVisibleCandidate = findExactCandidateMatch(submittedText, searchResults);
    if (exactVisibleCandidate) {
      return exactVisibleCandidate.canonicalPlayerId;
    }

    for (const cachedCandidates of searchCacheRef.current.values()) {
      const exactCachedCandidate = findExactCandidateMatch(submittedText, cachedCandidates);
      if (exactCachedCandidate) {
        return exactCachedCandidate.canonicalPlayerId;
      }
    }

    return null;
  }

  async function submitPlayer({
    submittedCanonicalPlayerId,
    submittedPlayerText: nextSubmittedPlayerText = submittedPlayerText
  }: {
    submittedCanonicalPlayerId?: string;
    submittedPlayerText?: string;
  } = {}) {
    /* v8 ignore next 3 -- the submission form only renders for active attempts with a session */
    if (!sessionContext || !attemptState || attemptState.status !== 'active') {
      return;
    }

    const normalizedPlayerText = nextSubmittedPlayerText.trim();
    if (!normalizedPlayerText || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionError(null);
    setStatusMessage(null);
    const candidateIdFromText =
      submittedCanonicalPlayerId ?? resolveCanonicalCandidateIdFromText(normalizedPlayerText);

    try {
      const result = await submitConnection({
        practiceAttemptId: attemptState.practiceAttemptId,
        sessionContext,
        ...(candidateIdFromText
          ? {
              submittedCanonicalPlayerId: candidateIdFromText
            }
          : {}),
        submittedPlayerText: normalizedPlayerText
      });

      startTransition(() => {
        if (result.kind === 'accepted') {
          setAttemptState({
            ...attemptState,
            chain: result.chain,
            completionResult: result.completionResult,
            currentPlayer: result.currentPlayer,
            status: result.attemptStatus,
            stepCount: result.stepCount
          });
          setSearchResults([]);
          setSubmittedPlayerText('');
          setStatusMessage(
            result.attemptStatus === 'completed'
              ? 'Challenge complete. Your final metrics are now available.'
              : `${result.currentPlayer.displayName} accepted. Keep the chain moving.`
          );
          return;
        }

        if (result.kind === 'rejected') {
          setSubmissionError(result);
          return;
        }

        if (result.kind === 'attempt_not_active') {
          setAttemptState({
            ...attemptState,
            completionResult: result.completionResult,
            status: result.status
          });
          setStatusMessage(result.message);
          return;
        }

        setStatusMessage(result.message);
      });
    } catch {
      startTransition(() => {
        setStatusMessage('The submission could not be processed. Please try again.');
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitPlayer();
  }

  useEffect(() => {
    if (!sessionContext || !attemptState || attemptState.status !== 'active') {
      setSearchResults([]);
      return;
    }

    const trimmedQuery = submittedPlayerText.trim();
    if (trimmedQuery.length < MIN_SEARCH_QUERY_LENGTH || isSubmitting) {
      setSearchResults([]);
      return;
    }

    const normalizedQuery = normalizeSearchInput(trimmedQuery);
    if (!normalizedQuery) {
      setSearchResults([]);
      return;
    }

    const exactCached = searchCacheRef.current.get(normalizedQuery);
    if (exactCached) {
      setSearchResults(exactCached);
      return;
    }

    let prefixCandidates: PracticePlayerSearchCandidate[] | null = null;
    let longestPrefixLength = 0;
    for (const [cachedQuery, cachedCandidates] of searchCacheRef.current.entries()) {
      if (cachedQuery.length < MIN_SEARCH_QUERY_LENGTH || normalizedQuery.length < cachedQuery.length) {
        continue;
      }

      if (!normalizedQuery.startsWith(cachedQuery) || cachedQuery.length < longestPrefixLength) {
        continue;
      }

      const filteredCandidates = filterCachedCandidates(cachedCandidates, normalizedQuery);
      if (filteredCandidates.length === 0) {
        continue;
      }

      prefixCandidates = filteredCandidates;
      longestPrefixLength = cachedQuery.length;
    }

    if (prefixCandidates) {
      setSearchResults(prefixCandidates);
    }

    let cancelled = false;
    const activePracticeAttemptId = attemptState.practiceAttemptId;
    const activeSessionContext = sessionContext;
    const activeRequestId = latestSearchRequestIdRef.current + 1;
    latestSearchRequestIdRef.current = activeRequestId;

    async function loadSuggestions() {
      try {
        const candidates = await searchPlayers(
          activePracticeAttemptId,
          trimmedQuery,
          activeSessionContext
        );
        if (!cancelled && activeRequestId === latestSearchRequestIdRef.current) {
          const cache = searchCacheRef.current;
          cache.set(normalizedQuery, candidates);
          if (cache.size > SEARCH_CACHE_MAX_ENTRIES) {
            const oldestKey = cache.keys().next().value;
            if (typeof oldestKey === 'string') {
              cache.delete(oldestKey);
            }
          }

          setSearchResults(candidates);
        }
      } catch {
        if (!cancelled && activeRequestId === latestSearchRequestIdRef.current) {
          setSearchResults([]);
        }
      }
    }

    const timeoutId = window.setTimeout(() => {
      void loadSuggestions();
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [attemptState, isSubmitting, searchPlayers, sessionContext, submittedPlayerText]);

  useEffect(() => {
    function handleDocumentInteraction(event: MouseEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent && event.key === 'Escape') {
        setSearchResults([]);
        return;
      }

      if (!(event instanceof MouseEvent)) {
        return;
      }

      const targetNode = event.target as Node | null;
      if (!targetNode || !submissionFormRef.current) {
        return;
      }

      if (!submissionFormRef.current.contains(targetNode)) {
        setSearchResults([]);
      }
    }

    document.addEventListener('mousedown', handleDocumentInteraction);
    document.addEventListener('keydown', handleDocumentInteraction);
    return () => {
      document.removeEventListener('mousedown', handleDocumentInteraction);
      document.removeEventListener('keydown', handleDocumentInteraction);
    };
  }, []);

  const requestFullPath = useCallback(async (practiceAttemptId: string) => {
    /* v8 ignore next 3 -- the review action only renders while a session is still available */
    if (!sessionContext) {
      return;
    }

    const nextRequestId = latestFullPathRequestIdRef.current + 1;
    latestFullPathRequestIdRef.current = nextRequestId;
    setFullPathView({
      kind: 'loading'
    });
    setStatusMessage(null);

    try {
      const result = await getPracticeFullPath(practiceAttemptId, sessionContext);

      if (latestFullPathRequestIdRef.current !== nextRequestId) {
        return;
      }

      startTransition(() => {
        if (
          result.kind === 'available' ||
          result.kind === 'temporary_unavailable' ||
          result.kind === 'unavailable_invalid_or_incomplete'
        ) {
          setFullPathView({
            kind: 'visible',
            result
          });
          return;
        }

        setFullPathView({
          kind: 'hidden'
        });
        setStatusMessage(result.message);
      });
    } catch {
      if (latestFullPathRequestIdRef.current !== nextRequestId) {
        return;
      }

      startTransition(() => {
        setFullPathView({
          kind: 'visible',
          result: createGenericTemporaryFullPathResult(practiceAttemptId)
        });
      });
    }
  }, [getPracticeFullPath, sessionContext]);

  const handleOpenFullPath = useCallback(async () => {
    /* v8 ignore next 3 -- the review action only renders for completed attempts with a live session */
    if (!attemptState || attemptState.status !== 'completed') {
      return;
    }

    await requestFullPath(attemptState.practiceAttemptId);
  }, [attemptState, requestFullPath]);

  const handleCloseFullPath = useCallback(async () => {
    /* v8 ignore next 3 -- close actions only render while a completed attempt is still present */
    if (!attemptState) {
      return;
    }

    latestFullPathRequestIdRef.current += 1;
    startTransition(() => {
      setFullPathView({
        kind: 'hidden'
      });
    });

    /* v8 ignore next 3 -- the close request only runs while the session remains bound */
    if (!sessionContext) {
      return;
    }

    try {
      await closePracticeFullPath(attemptState.practiceAttemptId, sessionContext);
    } catch {
      // The review closes locally even when the best-effort close acknowledgement fails.
    }
  }, [attemptState, closePracticeFullPath, sessionContext]);

  async function handleGiveUpPractice() {
    /* v8 ignore next 3 -- defensive guard; the give-up button only renders for active attempts with a session */
    if (!sessionContext || !attemptState || attemptState.status !== 'active' || isGivingUp) {
      return;
    }

    setIsGivingUp(true);
    setStatusMessage(null);
    setSubmissionError(null);

    try {
      const result: PracticeGiveUpResult = await giveUpPractice({
        practiceAttemptId: attemptState.practiceAttemptId,
        sessionContext
      });

      if (result.kind === 'given_up') {
        startTransition(() => {
          setAttemptState(result.attemptState);
          setSearchResults([]);
          setSubmittedPlayerText('');
        });
        void requestFullPath(result.attemptState.practiceAttemptId);
        return;
      }

      if (result.kind === 'attempt_not_active') {
        startTransition(() => {
          setAttemptState({
            ...attemptState,
            completionResult: result.completionResult,
            status: result.status
          });
          setStatusMessage(result.message);
        });
        return;
      }

      startTransition(() => {
        setStatusMessage(result.message);
      });

      if (result.kind === 'not_found') {
        onPracticeAttemptChange?.(null);
      }
    } catch {
      startTransition(() => {
        setStatusMessage('The practice attempt could not be given up right now. Please try again.');
      });
    } finally {
      setIsGivingUp(false);
    }
  }

  async function handleExitPractice() {
    /* v8 ignore next 3 -- defensive guard; the exit button only renders when both session and attempt are present */
    if (!sessionContext || !attemptState || isExiting) {
      return;
    }

    setIsExiting(true);
    setStatusMessage(null);

    try {
      const result = await exitPractice({
        practiceAttemptId: attemptState.practiceAttemptId,
        sessionContext
      });

      if (result.kind !== 'exited') {
        startTransition(() => {
          setStatusMessage(result.message);
        });
        return;
      }

      if (result.status === 'abandoned') {
        startTransition(() => {
          setAttemptState(null);
          setSearchResults([]);
          setSubmissionError(null);
          setSubmittedPlayerText('');
          setStatusMessage('Practice attempt ended.');
        });
        initializationKeyRef.current = `${sessionSignature}:exit`;
        onPracticeAttemptChange?.(null);
        onActiveExit?.();
        return;
      }

      startTransition(() => {
        setAttemptState({
          ...attemptState,
          status: result.status
        });
        setStatusMessage('Completed results remain visible for this session.');
      });
    } catch {
      startTransition(() => {
        setStatusMessage('The practice attempt could not be exited right now. Please try again.');
      });
    } finally {
      setIsExiting(false);
    }
  }

  async function handleStartNewChallenge() {
    await handleStartPractice();
  }

  if (!sessionContext) {
    return (
      <section className="practice-page" data-testid="single-player-practice-page">
        <p className="eyebrow">Solo Practice</p>
        <h1>Single-Player Practice</h1>
        <p>Start a guest session or sign in to open a single-player NHL connections challenge.</p>
        <article className="guest-state-card" data-testid="practice-access-card">
          <div className="guest-action-row">
            <button
              disabled={!onContinueAsGuest}
              onClick={onContinueAsGuest}
              type="button"
            >
              Play as Guest
            </button>
            <button
              disabled={!onContinueAsRegistered}
              onClick={onContinueAsRegistered}
              type="button"
            >
              Login
            </button>
          </div>
        </article>
      </section>
    );
  }

  return (
    <SinglePlayerPracticeStartPage
      attemptState={attemptState}
      failure={!attemptState ? loadFailure : null}
      isLoading={loadPhase !== null}
      onRetryStart={loadPhase === null ? handleStartPractice : undefined}
      retryLabel={nextRetryLabel(loadFailure)}
    >
      {statusMessage && !submissionError ? (
        <p data-testid="practice-status-message" role="status">
          {statusMessage}
        </p>
      ) : null}

      {isAttemptActive ? (
        <>
          <form
            className="practice-submission-form"
            data-testid="practice-submission-form"
            onSubmit={handleSubmit}
            ref={submissionFormRef}
          >
            <label htmlFor="practice-submission-input">Next teammate</label>
            <div className="turn-submission-search-field">
              <input
                aria-controls="practice-submission-suggestions"
                aria-expanded={searchResults.length > 0}
                autoComplete="off"
                disabled={isSubmitting}
                id="practice-submission-input"
                maxLength={60}
                onChange={(event) => {
                  setSubmittedPlayerText(event.target.value);
                }}
                placeholder="Type a full NHL player name"
                type="search"
                value={submittedPlayerText}
              />
              <PlayerSearchSuggestions
                candidates={searchResults}
                disabled={isSubmitting}
                onSelect={(candidate) => {
                  setSubmittedPlayerText(candidate.displayName);
                  setSearchResults([]);
                  void submitPlayer({
                    submittedCanonicalPlayerId: candidate.canonicalPlayerId,
                    submittedPlayerText: candidate.displayName
                  });
                }}
                suggestionsId="practice-submission-suggestions"
                testId="practice-submission-suggestions"
              />
            </div>
            <div className="guest-action-row">
              <button disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Submitting...' : 'Submit Connection'}
              </button>
              <button
                disabled={isExiting || isGivingUp || isSubmitting}
                onClick={() => {
                  void handleGiveUpPractice();
                }}
                type="button"
              >
                {isGivingUp ? 'Giving Up...' : 'Give Up'}
              </button>
              <button
                disabled={isExiting || isGivingUp}
                onClick={() => {
                  void handleExitPractice();
                }}
                type="button"
              >
                {isExiting ? 'Exiting...' : 'Exit Practice'}
              </button>
            </div>
          </form>
          <SubmissionErrorBanner error={submissionError} />
        </>
      ) : null}

      {isAttemptCompleted ? (
        <>
          <CompletionResultPanel
            completionResult={attemptState!.completionResult}
            endPlayer={attemptState!.endPlayer}
            fullPathResult={fullPathResult}
            isLoadingFullPath={isFullPathLoading}
            onCloseFullPath={() => {
              void handleCloseFullPath();
            }}
            onRetryFullPath={() => {
              void handleOpenFullPath();
            }}
            onStartNewChallenge={() => {
              void handleStartNewChallenge();
            }}
            onViewFullPath={() => {
              void handleOpenFullPath();
            }}
          />
          <div className="guest-action-row">
            <button
              disabled={isExiting}
              onClick={() => {
                void handleExitPractice();
              }}
              type="button"
            >
              {isExiting ? 'Saving...' : 'Keep Results Visible'}
            </button>
          </div>
        </>
      ) : null}

      {isAttemptAbandoned ? (
        <article className="guest-state-card" data-testid="practice-abandoned-state">
          <h2>Practice Ended</h2>
          <p>This session no longer has an active practice attempt.</p>
          <button
            onClick={() => {
              void handleStartNewChallenge();
            }}
            type="button"
          >
            Start New Challenge
          </button>
        </article>
      ) : null}
    </SinglePlayerPracticeStartPage>
  );
}
