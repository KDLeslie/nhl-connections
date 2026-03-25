/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Render UC-06 turn submission input, shared turn-state sync, and ambiguity selection controls. */
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { TURN_REASON_COPY, TURN_STATUS_COPY } from '../../constants/turnCopy';
import { ParticipantList } from '../ParticipantList/ParticipantList';
import { ResyncBanner } from '../ResyncBanner/ResyncBanner';
import { SpectatorInputOverlay } from '../SpectatorInputOverlay/SpectatorInputOverlay';
import { TurnIndicator } from '../TurnIndicator/TurnIndicator';
import { ChainPanel } from '../chain-panel/ChainPanel';
import type { MatchSessionContext } from '../../services/connectionValidationApi';
import {
  getMatchTurnState,
  searchMatchPlayers,
  type MatchPlayerSearchCandidate,
  type MatchTurnState
} from '../../services/matchTurnState';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import type { TurnIndicatorState } from '../../types/turnIndicator';
import {
  resolveTurnSubmissionAmbiguity,
  submitTurnSubmission,
  type TurnSubmissionResult
} from '../../services/turnSubmission';

export interface TurnSubmissionPanelProps {
  initialCurrentPlayerId?: string;
  initialTurnId?: string;
  loadTurnState?: (matchId: string) => Promise<MatchTurnState>;
  matchId: string;
  onResult?: (result: TurnSubmissionResult) => void;
  readOnly?: boolean;
  readOnlyMessage?: string;
  sessionContext?: MatchSessionContext;
}

const DEFAULT_PLAYER_IMAGE_URL = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
const MIN_SEARCH_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 180;

function buildSubmissionId() {
  return `submission-${Date.now()}`;
}

function parseTurnSequence(turnId: string) {
  const match = /^turn-(\d+)$/u.exec(turnId.trim());
  return match ? Number(match[1]) : null;
}

function normalizeCanonicalPlayerId(canonicalPlayerId?: string | null) {
  if (!canonicalPlayerId || typeof canonicalPlayerId !== 'string') {
    return '';
  }

  return canonicalPlayerId.replace(/\D+/g, '');
}

function buildPlayerImageUrl(canonicalPlayerId?: string | null) {
  const normalizedPlayerId = normalizeCanonicalPlayerId(canonicalPlayerId);
  if (!normalizedPlayerId) {
    return DEFAULT_PLAYER_IMAGE_URL;
  }

  return `https://assets.nhle.com/mugs/nhl/latest/${normalizedPlayerId}.png`;
}

function handlePlayerImageError(event: React.SyntheticEvent<HTMLImageElement>) {
  if (event.currentTarget.src === DEFAULT_PLAYER_IMAGE_URL) {
    return;
  }

  event.currentTarget.src = DEFAULT_PLAYER_IMAGE_URL;
}

function formatCandidateId(canonicalPlayerId: string) {
  const normalizedPlayerId = normalizeCanonicalPlayerId(canonicalPlayerId);
  return normalizedPlayerId || canonicalPlayerId;
}

function firstErrorMessage(result: Extract<TurnSubmissionResult, { kind: 'rejected' }>) {
  const firstError = Array.isArray(result.errors) ? result.errors[0] : null;
  if (!firstError) {
    return TURN_STATUS_COPY.rejected;
  }

  return TURN_REASON_COPY[firstError.reasonCode] ?? firstError.message;
}

function buildPriorOccurrenceMessage(result: Extract<TurnSubmissionResult, { kind: 'rejected' }>) {
  const firstError = Array.isArray(result.errors) ? result.errors[0] : null;
  if (!firstError) {
    return null;
  }

  const priorChainEntryId = firstError.priorChainEntryId;
  const priorOrderIndex = firstError.priorOrderIndex;
  const hasEntryId = typeof priorChainEntryId === 'string' && priorChainEntryId.length > 0;
  const hasOrderIndex = typeof priorOrderIndex === 'number';

  if (!hasEntryId && !hasOrderIndex) {
    return null;
  }

  if (hasEntryId && hasOrderIndex) {
    return `Previously used at ${priorChainEntryId} (position ${priorOrderIndex + 1}).`;
  }

  if (hasEntryId) {
    return `Previously used at ${priorChainEntryId}.`;
  }

  if (hasOrderIndex) {
    return `Previously used at position ${priorOrderIndex + 1}.`;
  }

  return null;
}

function buildSuggestionMeta(candidate: MatchPlayerSearchCandidate) {
  return [candidate.teamDisplayName, candidate.seasonLabel, candidate.position]
    .filter((value) => typeof value === 'string' && value.trim().length > 0)
    .join(' · ');
}

function normalizeAmbiguityMetaValue(value: string | undefined) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  return trimmed.toLowerCase() === 'unknown' ? null : trimmed;
}

function buildAmbiguityMeta(candidate: {
  position: string;
  seasonLabel: string;
  teamDisplayName: string;
}) {
  return [candidate.teamDisplayName, candidate.seasonLabel, candidate.position]
    .map((value) => normalizeAmbiguityMetaValue(value))
    .filter((value): value is string => value !== null)
    .join(' · ');
}

/**
 * Render the turn-submission panel.
 */
export function TurnSubmissionPanel(props: TurnSubmissionPanelProps) {
  const {
    initialTurnId = 'turn-1',
    loadTurnState,
    matchId,
    onResult,
    readOnly = false,
    readOnlyMessage = 'Spectator mode mirrors the live turn state, but only active participants can submit teammates.',
    sessionContext
  } = props;
  const [submissionText, setSubmissionText] = useState('');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [turnId, setTurnId] = useState(initialTurnId);
  const [turnState, setTurnState] = useState<MatchTurnState | null>(null);
  const [result, setResult] = useState<TurnSubmissionResult | null>(null);
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchResults, setSearchResults] = useState<MatchPlayerSearchCandidate[]>([]);
  const [turnStateSyncError, setTurnStateSyncError] = useState<string | null>(null);
  const [turnStateSyncState, setTurnStateSyncState] = useState<'failed' | 'idle' | 'resyncing'>('idle');
  const [chainRefreshToken, setChainRefreshToken] = useState(0);
  const deferredSubmissionText = useDeferredValue(submissionText);
  const panelRef = useRef<HTMLElement | null>(null);
  const observedTurnIdRef = useRef<string | null>(null);
  const turnIdRef = useRef(initialTurnId);

  const updateTurnId = useCallback((nextTurnId: string) => {
    const currentTurnSequence = parseTurnSequence(turnIdRef.current);
    const nextTurnSequence = parseTurnSequence(nextTurnId);

    if (
      typeof currentTurnSequence === 'number' &&
      typeof nextTurnSequence === 'number' &&
      nextTurnSequence < currentTurnSequence
    ) {
      return;
    }

    turnIdRef.current = nextTurnId;
    setTurnId(nextTurnId);
  }, []);

  const loadCurrentTurnState = useCallback(async () => {
    if (loadTurnState) {
      return loadTurnState(matchId);
    }

    if (!sessionContext) {
      throw new Error('An active match session is required for turn-state refresh.');
    }

    return getMatchTurnState(matchId, sessionContext);
  }, [loadTurnState, matchId, sessionContext]);

  useEffect(() => {
    let cancelled = false;

    async function refreshTurnState() {
      try {
        if (turnStateSyncState === 'failed' && !cancelled) {
          setTurnStateSyncState('resyncing');
        }
        const nextTurnState = await loadCurrentTurnState();
        if (cancelled) {
          return;
        }

        setTurnState(nextTurnState);
        updateTurnId(nextTurnState.turnId);
        setTurnStateSyncError(null);
        setTurnStateSyncState('idle');
      } catch {
        if (!cancelled) {
          setTurnState((current) => current);
          setTurnStateSyncError('Unable to refresh turn state snapshot.');
          setTurnStateSyncState('failed');
        }
      }
    }

    void refreshTurnState();
    const intervalId = window.setInterval(() => {
      void refreshTurnState();
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [loadCurrentTurnState, turnStateSyncState, updateTurnId]);

  useEffect(() => {
    turnIdRef.current = initialTurnId;
    setTurnId(initialTurnId);
    observedTurnIdRef.current = null;
    setChainRefreshToken(0);
  }, [initialTurnId, matchId]);

  useEffect(() => {
    const nextTurnId = turnState?.turnId ?? null;
    if (!nextTurnId) {
      return;
    }

    if (observedTurnIdRef.current === null) {
      observedTurnIdRef.current = nextTurnId;
      return;
    }

    if (observedTurnIdRef.current !== nextTurnId) {
      observedTurnIdRef.current = nextTurnId;
      setChainRefreshToken((current) => current + 1);
    }
  }, [turnState?.turnId]);

  useEffect(() => {
    if (readOnly || !sessionContext) {
      setSearchResults([]);
      return;
    }

    const activeSessionContext = sessionContext;
    const trimmedQuery = deferredSubmissionText.trim();
    if (trimmedQuery.length < MIN_SEARCH_QUERY_LENGTH) {
      setSearchResults([]);
      return;
    }

    if (isSubmitting) {
      setSearchResults([]);
      return;
    }

    if (result?.kind === 'ambiguous') {
      return;
    }

    let cancelled = false;

    async function loadSuggestions() {
      try {
        const candidates = await searchMatchPlayers(matchId, trimmedQuery, activeSessionContext);
        if (!cancelled) {
          setSearchResults(candidates);
        }
      } catch {
        if (!cancelled) {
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
  }, [deferredSubmissionText, isSubmitting, matchId, readOnly, result?.kind, sessionContext]);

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
      if (!targetNode || !panelRef.current) {
        return;
      }

      if (!panelRef.current.contains(targetNode)) {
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

  const statusMessage = useMemo(() => {
    if (requestErrorMessage) {
      return requestErrorMessage;
    }

    if (!result) {
      if (readOnly) {
        return readOnlyMessage;
      }

      return 'Select a suggested teammate card to validate and advance the turn.';
    }

    if (result.kind === 'rejected') {
      return firstErrorMessage(result);
    }

    return TURN_STATUS_COPY[result.validationStatus] ?? TURN_STATUS_COPY.rejected;
  }, [readOnly, readOnlyMessage, requestErrorMessage, result]);

  const priorOccurrenceMessage = useMemo(() => {
    if (!result || result.kind !== 'rejected') {
      return null;
    }

    return buildPriorOccurrenceMessage(result);
  }, [result]);

  const turnBannerLabel = turnState?.isCurrentUsersTurn
    ? 'Your turn'
    : `Waiting for ${turnState?.currentParticipantLabel ?? 'the active player'}`;

  const currentPlayerName = turnState?.currentPlayer?.displayName ?? 'Loading player name...';
  const startingPlayerName = turnState?.startingPlayer?.displayName ?? 'Loading player name...';
  const isSpectator =
    turnState?.isSpectator === true ||
    (turnState?.participants ?? []).some(
      (participant) =>
        participant.participantId === sessionContext?.participantId &&
        participant.role === 'spectator'
    );
  const effectiveResyncState = turnState?.resyncState ?? turnStateSyncState;
  const effectiveResyncError = turnState?.errorMessage ?? turnStateSyncError;
  const turnIndicatorState: TurnIndicatorState = {
    activePlayerAvatar: turnState?.activePlayerAvatar ?? null,
    activePlayerId: turnState?.activePlayerId ?? turnState?.currentPlayer?.canonicalPlayerId ?? '',
    activePlayerName: turnState?.activePlayerName ?? currentPlayerName,
    errorMessage: effectiveResyncError,
    expiresAt: turnState?.expiresAt,
    isPaused: turnState?.isPaused === true,
    isSpectator,
    matchId: turnState?.matchId ?? matchId,
    participants: turnState?.participants ?? [],
    remainingMs: turnState?.remainingMs ?? 0,
    resyncState: effectiveResyncState,
    serverTimestamp: turnState?.serverTimestamp ?? new Date().toISOString(),
    statusMessage: turnState?.statusMessage ?? null,
    turnId
  };
  const chainSessionContext: ProfileSessionContext | null = useMemo(() => {
    if (!sessionContext) {
      return null;
    }

    if (sessionContext.playerType === 'registered_user') {
      return {
        playerType: 'registered_user',
        sessionId: sessionContext.sessionId
      };
    }

    return {
      guestSessionId: sessionContext.guestSessionId,
      playerType: 'guest_user'
    };
  }, [sessionContext]);

  async function refreshAfterSuccessfulStateChange() {
    try {
      if (turnStateSyncState === 'failed') {
        setTurnStateSyncState('resyncing');
      }
      const nextTurnState = await loadCurrentTurnState();
      setTurnState(nextTurnState);
      updateTurnId(nextTurnState.turnId);
      setTurnStateSyncError(null);
      setTurnStateSyncState('idle');
    } catch {
      setTurnStateSyncError('Unable to refresh turn state snapshot.');
      setTurnStateSyncState('failed');
      // Keep the current UI state; polling will retry shortly.
    }
  }

  async function handleSubmit(submittedPlayerText = submissionText) {
    if (readOnly || !sessionContext) {
      return;
    }

    const normalizedSubmissionText = submittedPlayerText.trim();
    if (!normalizedSubmissionText) {
      return;
    }

    setIsSubmitting(true);
    setRequestErrorMessage(null);
    const nextSubmissionId = submissionId ?? buildSubmissionId();

    try {
      const nextResult = await submitTurnSubmission(
        matchId,
        {
          submissionId: nextSubmissionId,
          submittedPlayerText: normalizedSubmissionText,
          turnId: turnIdRef.current
        },
        sessionContext
      );

      setSubmissionId(nextResult.kind === 'ambiguous' ? nextSubmissionId : null);
      setResult(nextResult);

      if (nextResult.kind === 'accepted') {
        setSubmissionText('');
        setSearchResults([]);
        await refreshAfterSuccessfulStateChange();
        setChainRefreshToken((current) => current + 1);
      }

      if (
        nextResult.kind === 'rejected' &&
        typeof nextResult.expectedTurnId === 'string' &&
        nextResult.expectedTurnId.trim().length > 0
      ) {
        updateTurnId(nextResult.expectedTurnId);
      }

      onResult?.(nextResult);
    } catch (error) {
      setRequestErrorMessage(
        error instanceof Error
          ? error.message
          : 'Turn submission failed unexpectedly. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResolveAmbiguity(activeSubmissionId: string, candidateId: string) {
    if (readOnly || !sessionContext) {
      return;
    }

    setIsSubmitting(true);
    setRequestErrorMessage(null);

    try {
      const nextResult = await resolveTurnSubmissionAmbiguity(
        matchId,
        activeSubmissionId,
        {
          candidateId
        },
        sessionContext
      );

      setSubmissionId(null);
      setResult(nextResult);

      if (nextResult.kind === 'accepted') {
        setSubmissionText('');
        setSearchResults([]);
        await refreshAfterSuccessfulStateChange();
        setChainRefreshToken((current) => current + 1);
      }

      onResult?.(nextResult);
    } catch (error) {
      setRequestErrorMessage(
        error instanceof Error
          ? error.message
          : 'Ambiguity resolution failed unexpectedly. Please retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-live="polite"
      className="turn-submission-panel"
      data-testid="turn-submission-panel"
      ref={panelRef}
    >
      <div
        className={`turn-submission-turn-banner ${turnState?.isCurrentUsersTurn ? 'turn-submission-turn-banner--active' : 'turn-submission-turn-banner--waiting'}`}
        data-testid="turn-submission-turn-banner"
      >
        <p className="turn-submission-turn-eyebrow">Current turn</p>
        <strong data-testid="turn-submission-current-turn">{turnBannerLabel}</strong>
        <span data-testid="turn-submission-turn-id">{turnId}</span>
      </div>
      <ResyncBanner
        errorMessage={effectiveResyncError}
        onRetry={() => {
          void refreshAfterSuccessfulStateChange();
        }}
        resyncState={effectiveResyncState}
      />
      <TurnIndicator
        onRetryResync={() => {
          void refreshAfterSuccessfulStateChange();
        }}
        state={turnIndicatorState}
      />
      <ParticipantList participants={turnIndicatorState.participants} />
      <SpectatorInputOverlay isSpectator={isSpectator} />

      <div className="turn-submission-summary-grid turn-submission-player-grid">
        <article className="turn-submission-player-card">
          <div className="turn-submission-player-card__media">
            <img
              alt={`${startingPlayerName} headshot`}
              onError={handlePlayerImageError}
              src={buildPlayerImageUrl(turnState?.startingPlayer?.canonicalPlayerId)}
            />
          </div>
          <div className="turn-submission-player-card__body">
            <p className="turn-submission-section-label">Starting player</p>
            <strong data-testid="turn-submission-starting-player">{startingPlayerName}</strong>
            {turnState?.startingPlayer?.canonicalPlayerId ? (
              <span>#{formatCandidateId(turnState.startingPlayer.canonicalPlayerId)}</span>
            ) : null}
          </div>
        </article>
        <article className="turn-submission-player-card">
          <div className="turn-submission-player-card__media">
            <img
              alt={`${currentPlayerName} headshot`}
              onError={handlePlayerImageError}
              src={buildPlayerImageUrl(turnState?.currentPlayer?.canonicalPlayerId)}
            />
          </div>
          <div className="turn-submission-player-card__body">
            <p className="turn-submission-section-label">Current player</p>
            <strong data-testid="turn-submission-current-player">{currentPlayerName}</strong>
            {turnState?.currentPlayer?.canonicalPlayerId ? (
              <span>#{formatCandidateId(turnState.currentPlayer.canonicalPlayerId)}</span>
            ) : null}
          </div>
        </article>
      </div>

      {sessionContext && chainSessionContext ? (
        <div className="turn-submission-chain-list" data-testid="turn-submission-chain-panel">
          <p className="turn-submission-section-label">Chain of guessed players</p>
          <ChainPanel
            matchId={matchId}
            participantId={sessionContext.participantId}
            participantRole={isSpectator ? 'spectator' : 'active'}
            refreshToken={`${matchId}:${chainRefreshToken}`}
            sessionContext={chainSessionContext}
            showHeading={false}
          />
        </div>
      ) : null}

      <h3>Submit Teammate</h3>
      <label htmlFor="turn-submission-input">Player full name (player name)</label>
      <input
        aria-controls="turn-submission-suggestions"
        aria-expanded={searchResults.length > 0}
        aria-readonly={readOnly}
        autoComplete="off"
        disabled={readOnly || isSubmitting || turnState?.isCurrentUsersTurn === false || isSpectator}
        id="turn-submission-input"
        maxLength={60}
        onChange={(event) => {
          setSubmissionText(event.target.value);
          setRequestErrorMessage(null);
        }}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            !readOnly &&
            !isSubmitting &&
            !isSpectator &&
            turnState?.isCurrentUsersTurn !== false &&
            submissionText.trim().length > 0
          ) {
            event.preventDefault();
            void handleSubmit(submissionText);
          }
        }}
        placeholder="Type a full NHL player name"
        type="search"
        value={submissionText}
      />

      {!readOnly && searchResults.length > 0 ? (
        <div
          className="turn-submission-suggestions"
          data-testid="turn-submission-suggestions"
          id="turn-submission-suggestions"
          role="listbox"
        >
          {searchResults.map((candidate) => {
            const meta = buildSuggestionMeta(candidate);

            return (
              <button
                className="turn-submission-suggestion"
                disabled={isSubmitting || turnState?.isCurrentUsersTurn === false || isSpectator}
                key={candidate.canonicalPlayerId}
                onClick={() => {
                  setSubmissionText(candidate.displayName);
                  setSearchResults([]);
                  void handleSubmit(candidate.displayName);
                }}
                role="option"
                type="button"
              >
                <img
                  alt={`${candidate.displayName} headshot`}
                  onError={handlePlayerImageError}
                  src={buildPlayerImageUrl(candidate.canonicalPlayerId)}
                />
                <span className="turn-submission-suggestion-copy">
                  <strong>{candidate.displayName}</strong>
                  {meta ? <small>{meta}</small> : null}
                </span>
                <small>#{formatCandidateId(candidate.canonicalPlayerId)}</small>
              </button>
            );
          })}
        </div>
      ) : null}

      <p data-testid="turn-submission-status">{statusMessage}</p>
      {priorOccurrenceMessage ? (
        <p data-testid="turn-submission-prior-occurrence">{priorOccurrenceMessage}</p>
      ) : null}

      {!readOnly && result?.kind === 'ambiguous' && submissionId ? (
        <div className="turn-submission-ambiguity" data-testid="turn-submission-ambiguity">
          <p>Select the correct player identity:</p>
          {result.disambiguation.candidates.map((candidate) => {
            const ambiguityMeta = buildAmbiguityMeta(candidate);
            const fallbackMeta = `#${formatCandidateId(candidate.candidateId)}`;

            return (
              <button
                className="turn-submission-ambiguity-option"
                key={candidate.candidateId}
                onClick={() => {
                  void handleResolveAmbiguity(submissionId, candidate.candidateId);
                }}
                type="button"
              >
                <img
                  alt={`${candidate.displayName} headshot`}
                  onError={handlePlayerImageError}
                  src={buildPlayerImageUrl(candidate.candidateId)}
                />
                <span>
                  <strong>{candidate.displayName}</strong>
                  <small>{ambiguityMeta || fallbackMeta}</small>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
