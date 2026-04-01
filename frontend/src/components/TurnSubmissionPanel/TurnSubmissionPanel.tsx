/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Render UC-06 turn submission input, shared turn-state sync, and ambiguity selection controls. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TURN_REASON_COPY, TURN_STATUS_COPY } from '../../constants/turnCopy';
import { TransientMatchAlert } from '../matchAlerts/TransientMatchAlert/TransientMatchAlert';
import { LobbyChatPanel } from '../lobby-chat/LobbyChatPanel/LobbyChatPanel';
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
import { connectTurnStateWebSocket } from '../../services/turnStateWebSocket';
import { deriveDisplayedRemainingMs } from '../../services/turnCountdown';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import {
  getProfileSummary,
  type ProfileSummaryResult
} from '../../services/profileApiClient';
import { getMatchTimeoutResult, resolveMatchTimeout } from '../../services/timeout/timeoutApi';
import type { TimeoutRealtimeEvent } from '../../services/timeout/timeoutRealtime';
import type { TimeoutResultViewState } from '../../services/timeout/timeoutViewState';
import type { TurnIndicatorState } from '../../types/turnIndicator';
import {
  type TurnSubmissionResult
} from '../../services/turnSubmission';
import { type TurnStateRealtimeEvent } from '../../services/turnStateEvents';
import { ValidationRetryStatus } from '../../features/uc44/components/ValidationRetryStatus/ValidationRetryStatus';
import { UC44_RETRY_POLL_MS } from '../../features/uc44/constants';
import {
  cancelSubmission as cancelSubmissionRequest,
  getSubmissionRetryStatus,
  resolveSubmissionAmbiguity,
  submitSubmission
} from '../../features/uc44/services/submissionApi';
import {
  applySubmissionResult,
  clearSubmissionFeedback,
  createInitialSubmissionFeedbackState,
  dismissExpiredSubmissionFeedback,
  updateSubmissionRetryStatus
} from '../../features/uc44/state/submissionFeedbackSlice';

export interface TurnSubmissionPanelProps {
  enableTimeoutEndgameFeedback?: boolean;
  initialCurrentPlayerId?: string;
  initialTurnId?: string;
  lobbyIdForRematchAndChat?: string | null;
  loadTurnState?: (matchId: string) => Promise<MatchTurnState>;
  matchId: string;
  onLeaveAfterMatchEnd?: () => void;
  onRequestRematch?: () => void | Promise<void>;
  onResult?: (result: TurnSubmissionResult) => void;
  profileSessionContext?: ProfileSessionContext | null;
  readOnly?: boolean;
  readOnlyMessage?: string;
  sessionContext?: MatchSessionContext;
  transientAlertDismissMs?: number;
}

const DEFAULT_PLAYER_IMAGE_URL = 'https://assets.nhle.com/mugs/nhl/default-skater.png';
const MIN_SEARCH_QUERY_LENGTH = 3;
const POST_MATCH_PROFILE_MAX_ATTEMPTS = 5;
const POST_MATCH_PROFILE_RETRY_DELAY_MS = 800;
const SEARCH_DEBOUNCE_MS = 70;
const SEARCH_CACHE_MAX_ENTRIES = 30;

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

function normalizeSearchInput(value: string) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

function findExactCandidateMatch(
  submittedPlayerText: string,
  candidates: MatchPlayerSearchCandidate[]
) {
  const normalizedSubmittedText = normalizeSearchInput(submittedPlayerText);
  if (!normalizedSubmittedText) {
    return null;
  }

  return (
    candidates.find((candidate) => normalizeSearchInput(candidate.displayName) === normalizedSubmittedText) ?? null
  );
}

function filterCachedCandidates(
  cachedCandidates: MatchPlayerSearchCandidate[],
  normalizedQuery: string
) {
  const compactQuery = normalizedQuery.replace(/\s+/gu, '');
  if (!normalizedQuery || !compactQuery) {
    return cachedCandidates;
  }

  return cachedCandidates.filter((candidate) => {
    const normalizedCandidate = normalizeSearchInput(candidate.displayName);
    const compactCandidate = normalizedCandidate.replace(/\s+/gu, '');
    return (
      normalizedCandidate.includes(normalizedQuery) ||
      compactCandidate.includes(compactQuery)
    );
  });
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

type MatchEndProfileSummary = Extract<ProfileSummaryResult, { kind: 'summary' }>;

function isMatchEndProfileSummary(
  profileSummary: ProfileSummaryResult
): profileSummary is MatchEndProfileSummary {
  return profileSummary.kind === 'summary';
}

type TimeoutOutcomeView = 'loss' | 'unknown' | 'win';

function resolveTimeoutOutcomeForParticipant({
  participantId,
  timeoutResult
}: {
  participantId: string | undefined;
  timeoutResult: TimeoutResultViewState;
}): TimeoutOutcomeView {
  if (!participantId) {
    return 'unknown';
  }

  if (timeoutResult.winnerParticipantId) {
    return timeoutResult.winnerParticipantId === participantId ? 'win' : 'loss';
  }

  if (timeoutResult.participantId === participantId) {
    return 'loss';
  }

  return 'win';
}

function buildTimeoutOutcomeLabel(outcome: TimeoutOutcomeView) {
  if (outcome === 'win') {
    return 'Victory';
  }

  if (outcome === 'loss') {
    return 'Defeat';
  }

  return 'Match Complete';
}

function areTimeoutResultsEqual(
  left: TimeoutResultViewState | null,
  right: TimeoutResultViewState | null
) {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.matchId === right.matchId &&
    left.outcome === right.outcome &&
    left.participantId === right.participantId &&
    left.reason === right.reason &&
    left.resolvedAt === right.resolvedAt &&
    left.winnerParticipantId === right.winnerParticipantId
  );
}

/**
 * Render the turn-submission panel.
 */
export function TurnSubmissionPanel(props: TurnSubmissionPanelProps) {
  const {
    enableTimeoutEndgameFeedback = false,
    initialTurnId = 'turn-1',
    lobbyIdForRematchAndChat = null,
    loadTurnState,
    matchId,
    onLeaveAfterMatchEnd,
    onRequestRematch,
    onResult,
    profileSessionContext = null,
    readOnly = false,
    readOnlyMessage = 'Spectator mode mirrors the live turn state, but only active participants can submit teammates.',
    sessionContext,
    transientAlertDismissMs = 3000
  } = props;
  const [submissionText, setSubmissionText] = useState('');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [turnId, setTurnId] = useState(initialTurnId);
  const [turnState, setTurnState] = useState<MatchTurnState | null>(null);
  const [result, setResult] = useState<TurnSubmissionResult | null>(null);
  const [feedbackState, setFeedbackState] = useState(createInitialSubmissionFeedbackState);
  const [warningAlert, setWarningAlert] = useState<{ body: string; id: string; title: string } | null>(
    null
  );
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchResults, setSearchResults] = useState<MatchPlayerSearchCandidate[]>([]);
  const [timeoutActionError, setTimeoutActionError] = useState<string | null>(null);
  const [timeoutResult, setTimeoutResult] = useState<TimeoutResultViewState | null>(null);
  const [preMatchProfile, setPreMatchProfile] = useState<MatchEndProfileSummary | null>(null);
  const [postMatchProfile, setPostMatchProfile] = useState<MatchEndProfileSummary | null>(null);
  const [isLoadingPostMatchProfile, setIsLoadingPostMatchProfile] = useState(false);
  const [isRequestingRematch, setIsRequestingRematch] = useState(false);
  const [isResolvingTimeout, setIsResolvingTimeout] = useState(false);
  const [turnStateSyncError, setTurnStateSyncError] = useState<string | null>(null);
  const [turnStateSyncState, setTurnStateSyncState] = useState<'failed' | 'idle' | 'resyncing'>('idle');
  const [turnSocketState, setTurnSocketState] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');
  const [countdownAnchorMs, setCountdownAnchorMs] = useState(() => Date.now());
  const [displayedRemainingMs, setDisplayedRemainingMs] = useState(0);
  const [chainRefreshToken, setChainRefreshToken] = useState(0);
  const panelRef = useRef<HTMLElement | null>(null);
  const [timeoutModalHost, setTimeoutModalHost] = useState<HTMLElement | null>(null);
  const observedTurnIdRef = useRef<string | null>(null);
  const searchCacheRef = useRef(new Map<string, MatchPlayerSearchCandidate[]>());
  const latestSearchRequestIdRef = useRef(0);
  const timeoutResolutionTurnRef = useRef<string | null>(null);
  const timeoutResultRef = useRef<TimeoutResultViewState | null>(null);
  const warningAlertTimeoutRef = useRef<number | null>(null);
  const lastShownWarningAlertIdRef = useRef<string | null>(null);
  const turnIdRef = useRef(initialTurnId);
  const resolvedProfileSessionContext = useMemo(() => {
    if (profileSessionContext) {
      return profileSessionContext;
    }

    if (!sessionContext) {
      return null;
    }

    if (sessionContext.playerType === 'registered_user') {
      return {
        playerType: 'registered_user',
        sessionId: sessionContext.sessionId
      } as const;
    }

    return {
      guestSessionId: sessionContext.guestSessionId,
      playerType: 'guest_user'
    } as const;
  }, [profileSessionContext, sessionContext]);

  const updateTurnId = useCallback((nextTurnId: string, options?: { allowRollback?: boolean }) => {
    const allowRollback = options?.allowRollback === true;
    const currentTurnSequence = parseTurnSequence(turnIdRef.current);
    const nextTurnSequence = parseTurnSequence(nextTurnId);

    if (
      !allowRollback &&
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

  const applyRealtimeTurnEvent = useCallback(
    (event: TurnStateRealtimeEvent) => {
      if (event.payload.matchId !== matchId) {
        return;
      }

      if (event.eventType === 'match.turn.desync') {
        setTurnState((current) =>
          current
            ? {
                ...current,
                resyncRequestedAt: event.payload.resyncRequestedAt,
                resyncState: 'resyncing',
                statusMessage: 'Resyncing turn state...'
              }
            : current
        );
        setTurnStateSyncState('resyncing');
        setTurnStateSyncError(null);
        return;
      }

      if (event.eventType === 'match.turn.resync.failed') {
        setTurnState((current) =>
          current
            ? {
                ...current,
                errorMessage: event.payload.errorMessage,
                resyncState: 'failed',
                statusMessage: event.payload.errorMessage
              }
            : current
        );
        setTurnStateSyncState('failed');
        setTurnStateSyncError(event.payload.errorMessage);
        return;
      }

      if (event.eventType === 'match.turn.state') {
        updateTurnId(event.payload.turnId);
      }

      setTurnStateSyncState('idle');
      setTurnStateSyncError(null);
    },
    [matchId, updateTurnId]
  );

  useEffect(() => {
    timeoutResultRef.current = timeoutResult;
  }, [timeoutResult]);

  useEffect(() => {
    setTimeoutResult(null);
    setTimeoutActionError(null);
    setPreMatchProfile(null);
    setPostMatchProfile(null);
    setIsLoadingPostMatchProfile(false);
    timeoutResolutionTurnRef.current = null;
  }, [matchId]);

  const timeoutProfileSessionContext = resolvedProfileSessionContext;

  useEffect(() => {
    if (!enableTimeoutEndgameFeedback || !timeoutProfileSessionContext) {
      return;
    }

    let cancelled = false;
    setPreMatchProfile(null);

    void getProfileSummary(timeoutProfileSessionContext)
      .then((profileSummary) => {
        if (cancelled || !isMatchEndProfileSummary(profileSummary)) {
          return;
        }

        setPreMatchProfile(profileSummary);
      })
      .catch(() => {
        if (!cancelled) {
          setPreMatchProfile(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enableTimeoutEndgameFeedback, matchId, timeoutProfileSessionContext]);

  const timeoutResultStableKey = timeoutResult
    ? [
        timeoutResult.matchId,
        timeoutResult.outcome,
        timeoutResult.participantId,
        timeoutResult.winnerParticipantId ?? '',
        timeoutResult.resolvedAt
      ].join(':')
    : null;

  useEffect(() => {
    if (
      !enableTimeoutEndgameFeedback ||
      !timeoutResultStableKey ||
      timeoutResult?.outcome !== 'match_ended' ||
      !timeoutProfileSessionContext
    ) {
      return;
    }

    let cancelled = false;
    const baselineProfile = preMatchProfile;
    const profileSessionContext = timeoutProfileSessionContext;

    async function refreshPostMatchProfile() {
      setIsLoadingPostMatchProfile(true);
      try {
        for (let attempt = 0; attempt < POST_MATCH_PROFILE_MAX_ATTEMPTS; attempt += 1) {
          let profileSummary: ProfileSummaryResult | null = null;

          try {
            profileSummary = await getProfileSummary(profileSessionContext);
          } catch {
            profileSummary = null;
          }

          if (cancelled) {
            return;
          }

          if (profileSummary && isMatchEndProfileSummary(profileSummary)) {
            const hasChangedSinceBaseline =
              !baselineProfile ||
              profileSummary.snapshotCapturedAt !== baselineProfile.snapshotCapturedAt ||
              profileSummary.eloRating !== baselineProfile.eloRating ||
              profileSummary.wins !== baselineProfile.wins ||
              profileSummary.losses !== baselineProfile.losses;

            if (hasChangedSinceBaseline || attempt === POST_MATCH_PROFILE_MAX_ATTEMPTS - 1) {
              setPostMatchProfile(profileSummary);
              return;
            }
          }

          if (attempt < POST_MATCH_PROFILE_MAX_ATTEMPTS - 1) {
            await new Promise<void>((resolve) => {
              window.setTimeout(resolve, POST_MATCH_PROFILE_RETRY_DELAY_MS);
            });
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPostMatchProfile(false);
        }
      }
    }

    void refreshPostMatchProfile();

    return () => {
      cancelled = true;
    };
  }, [
    enableTimeoutEndgameFeedback,
    preMatchProfile,
    timeoutProfileSessionContext,
    timeoutResult?.outcome,
    timeoutResultStableKey
  ]);

  const syncTimeoutOutcome = useCallback(
    async (nextTurnState: MatchTurnState) => {
      if (!enableTimeoutEndgameFeedback || !sessionContext) {
        return;
      }

      const currentTimeoutResult = timeoutResultRef.current;
      if (currentTimeoutResult?.outcome === 'match_ended') {
        return;
      }

      const currentTurnId = nextTurnState.turnId;
      const hasExpired =
        typeof nextTurnState.remainingMs === 'number' && nextTurnState.remainingMs <= 0;

      if (nextTurnState.isCurrentUsersTurn && hasExpired && timeoutResolutionTurnRef.current !== currentTurnId) {
        timeoutResolutionTurnRef.current = currentTurnId;
        setIsResolvingTimeout(true);

        try {
          const resolved = await resolveMatchTimeout(matchId, sessionContext, {
            turnId: currentTurnId
          });
          setTimeoutResult((current) => (areTimeoutResultsEqual(current, resolved) ? current : resolved));
        } catch {
          timeoutResolutionTurnRef.current = null;
        } finally {
          setIsResolvingTimeout(false);
        }
      }

      if (!hasExpired && !currentTimeoutResult) {
        return;
      }

      try {
        const resolved = await getMatchTimeoutResult(matchId, sessionContext, {
          turnId: currentTurnId
        });
        setTimeoutResult((current) => (areTimeoutResultsEqual(current, resolved) ? current : resolved));
      } catch {
        // Ignore timeout lookup failures while polling; the next poll retries.
      }
    },
    [enableTimeoutEndgameFeedback, matchId, sessionContext]
  );

  const refreshFromRealtimeEvent = useCallback(
    async (event: TurnStateRealtimeEvent) => {
      applyRealtimeTurnEvent(event);

      if (event.eventType === 'match.turn.desync' || event.eventType === 'match.turn.resync.failed') {
        return;
      }

      try {
        const nextTurnState = await loadCurrentTurnState();
        setTurnState(nextTurnState);
        updateTurnId(nextTurnState.turnId);
        setTurnStateSyncError(null);
        setTurnStateSyncState('idle');
        void syncTimeoutOutcome(nextTurnState);
      } catch {
        setTurnStateSyncError('Unable to refresh turn state snapshot.');
        setTurnStateSyncState('failed');
      }
    },
    [applyRealtimeTurnEvent, loadCurrentTurnState, syncTimeoutOutcome, updateTurnId]
  );

  const handleTimeoutRealtimeEvent = useCallback(
    (event: TimeoutRealtimeEvent) => {
      if (event.payload.matchId !== matchId) {
        return;
      }

      if (event.eventType === 'timeout.resolved') {
        setTimeoutResult((current) =>
          areTimeoutResultsEqual(current, event.payload) ? current : event.payload
        );
        setIsResolvingTimeout(false);
      }
    },
    [matchId]
  );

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

        const previousTurnSequence = parseTurnSequence(turnIdRef.current);
        const nextTurnSequence = parseTurnSequence(nextTurnState.turnId);
        const isTurnSequenceReset =
          typeof previousTurnSequence === 'number' &&
          typeof nextTurnSequence === 'number' &&
          nextTurnSequence < previousTurnSequence;
        const canRollbackForNewCycle =
          isTurnSequenceReset && timeoutResultRef.current?.outcome === 'match_ended';
        if (canRollbackForNewCycle) {
          timeoutResolutionTurnRef.current = null;
          setTimeoutResult(null);
          setTimeoutActionError(null);
          setPostMatchProfile(null);
          setIsLoadingPostMatchProfile(false);
        }

        setTurnState(nextTurnState);
        updateTurnId(nextTurnState.turnId, {
          allowRollback: canRollbackForNewCycle
        });
        setTurnStateSyncError(null);
        setTurnStateSyncState('idle');
        void syncTimeoutOutcome(nextTurnState);
      } catch {
        if (!cancelled) {
          setTurnState((current) => current);
          setTurnStateSyncError('Unable to refresh turn state snapshot.');
          setTurnStateSyncState('failed');
        }
      }
    }

    void refreshTurnState();

    return () => {
      cancelled = true;
    };
  }, [loadCurrentTurnState, syncTimeoutOutcome, turnStateSyncState, updateTurnId]);

  useEffect(() => {
    if (!sessionContext) {
      setTurnSocketState('disconnected');
      return;
    }

    setTurnSocketState('connecting');
    const connection = connectTurnStateWebSocket({
      matchId,
      onClose() {
        setTurnSocketState('disconnected');
      },
      onError() {
        setTurnSocketState('disconnected');
        setTurnStateSyncError('Live turn-state connection was interrupted. Retrying authoritative sync...');
      },
      onEvent(event) {
        void refreshFromRealtimeEvent(event);
      },
      onTimeoutEvent(event) {
        handleTimeoutRealtimeEvent(event);
      },
      onOpen() {
        setTurnSocketState('connected');
        setTurnStateSyncError(null);
      },
      sessionContext
    });

    return () => {
      connection.close();
    };
  }, [handleTimeoutRealtimeEvent, matchId, refreshFromRealtimeEvent, sessionContext]);

  useEffect(() => {
    if (turnSocketState !== 'disconnected') {
      return;
    }

    let cancelled = false;
    let refreshInFlight = false;
    async function refreshFallbackSnapshot() {
      if (refreshInFlight) {
        return;
      }

      refreshInFlight = true;
      try {
        const nextTurnState = await loadCurrentTurnState();
        if (cancelled) {
          return;
        }

        setTurnState(nextTurnState);
        updateTurnId(nextTurnState.turnId);
        setTurnStateSyncState('idle');
      } catch {
        if (!cancelled) {
          setTurnStateSyncState('failed');
        }
      } finally {
        refreshInFlight = false;
      }
    }

    void refreshFallbackSnapshot();
    const intervalId = window.setInterval(() => {
      void refreshFallbackSnapshot();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [loadCurrentTurnState, turnSocketState, updateTurnId]);

  useEffect(() => {
    turnIdRef.current = initialTurnId;
    setTurnId(initialTurnId);
    observedTurnIdRef.current = null;
    searchCacheRef.current.clear();
    latestSearchRequestIdRef.current = 0;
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
    const authoritativeRemainingMs = turnState?.remainingMs;
    if (typeof authoritativeRemainingMs !== 'number') {
      setDisplayedRemainingMs(0);
      return;
    }

    const updateDisplayedRemainingMs = () => {
      setDisplayedRemainingMs(
        deriveDisplayedRemainingMs({
          authoritativeRemainingMs,
          snapshotReceivedAtMs: countdownAnchorMs
        })
      );
    };

    updateDisplayedRemainingMs();
    const intervalId = window.setInterval(updateDisplayedRemainingMs, 250);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [countdownAnchorMs, turnState?.remainingMs, turnState?.turnId]);

  useEffect(() => {
    if (!turnState?.turnId) {
      return;
    }

    setCountdownAnchorMs(Date.now());
  }, [turnState?.remainingMs, turnState?.serverTimestamp, turnState?.turnId]);

  useEffect(() => {
    if (
      !enableTimeoutEndgameFeedback ||
      !sessionContext ||
      !turnState ||
      readOnly ||
      displayedRemainingMs > 0 ||
      timeoutResultRef.current?.outcome === 'match_ended' ||
      timeoutResolutionTurnRef.current === turnState.turnId
    ) {
      return;
    }

    timeoutResolutionTurnRef.current = turnState.turnId;
    setIsResolvingTimeout(true);
    setTimeoutActionError(null);

    void resolveMatchTimeout(matchId, sessionContext, {
      turnId: turnState.turnId
    })
      .then((resolved) => {
        setTimeoutResult((current) => (areTimeoutResultsEqual(current, resolved) ? current : resolved));
      })
      .catch(() => {
        timeoutResolutionTurnRef.current = null;
      })
      .finally(() => {
        setIsResolvingTimeout(false);
      });
  }, [
    displayedRemainingMs,
    enableTimeoutEndgameFeedback,
    matchId,
    readOnly,
    sessionContext,
    turnState
  ]);

  useEffect(() => {
    if (readOnly || !sessionContext) {
      setSearchResults([]);
      return;
    }

    const activeSessionContext = sessionContext;
    const trimmedQuery = submissionText.trim();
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

    let prefixCandidates: MatchPlayerSearchCandidate[] | null = null;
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
    const activeRequestId = latestSearchRequestIdRef.current + 1;
    latestSearchRequestIdRef.current = activeRequestId;

    async function loadSuggestions() {
      try {
        const candidates = await searchMatchPlayers(matchId, trimmedQuery, activeSessionContext);
        if (
          !cancelled &&
          activeRequestId === latestSearchRequestIdRef.current
        ) {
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
  }, [isSubmitting, matchId, readOnly, result?.kind, sessionContext, submissionText]);

  useEffect(() => {
    return () => {
      if (warningAlertTimeoutRef.current !== null) {
        window.clearTimeout(warningAlertTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!feedbackState.activeErrorGroup) {
      return;
    }

    const nextAlertId =
      feedbackState.activeErrorGroup.messageGroupId ?? feedbackState.activeErrorGroup.submissionId;
    if (lastShownWarningAlertIdRef.current === nextAlertId) {
      return;
    }
    lastShownWarningAlertIdRef.current = nextAlertId;

    const firstError = Array.isArray(feedbackState.activeErrorGroup.errors)
      ? feedbackState.activeErrorGroup.errors[0]
      : null;
    if (!firstError) {
      return;
    }

    if (warningAlertTimeoutRef.current !== null) {
      window.clearTimeout(warningAlertTimeoutRef.current);
    }

    const body =
      typeof firstError.reasonCode === 'string' && firstError.reasonCode.trim().length > 0
        ? (TURN_REASON_COPY[firstError.reasonCode] ?? firstError.message)
        : (firstError.message ?? TURN_STATUS_COPY.rejected);

    setWarningAlert({
      body,
      id: nextAlertId,
      title: 'Invalid connection'
    });

    warningAlertTimeoutRef.current = window.setTimeout(() => {
      setWarningAlert(null);
      warningAlertTimeoutRef.current = null;
    }, transientAlertDismissMs);
  }, [feedbackState.activeErrorGroup, transientAlertDismissMs]);

  useEffect(() => {
    if (!feedbackState.activeErrorGroup) {
      return;
    }

    const timeoutDelay = Math.max(feedbackState.activeErrorGroup.dismissAtMs - Date.now(), 0);
    const timeoutId = window.setTimeout(() => {
      setFeedbackState((current) => dismissExpiredSubmissionFeedback(current, Date.now()));
      setResult((current) => (current?.kind === 'rejected' ? null : current));
    }, timeoutDelay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [feedbackState.activeErrorGroup]);

  useEffect(() => {
    const activeRetryStatus = feedbackState.retryStatus;
    const activeSessionContext = sessionContext;
    const unavailableResult = result?.kind === 'validation_unavailable' ? result : null;

    if (!activeRetryStatus || !activeSessionContext || readOnly || !unavailableResult) {
      return;
    }

    const retryStatus = activeRetryStatus;
    const currentSessionContext: MatchSessionContext = activeSessionContext;
    const validationUnavailableResult: Extract<
      TurnSubmissionResult,
      { kind: 'validation_unavailable' }
    > = unavailableResult;

    let cancelled = false;

    async function pollRetryStatus() {
      try {
        const nextRetryStatus = await getSubmissionRetryStatus(
          matchId,
          retryStatus.submissionId ?? validationUnavailableResult.submissionId,
          currentSessionContext
        );
        if (!cancelled) {
          setFeedbackState((current) => updateSubmissionRetryStatus(current, nextRetryStatus));
        }
      } catch {
        if (!cancelled) {
          setFeedbackState((current) => current);
        }
      }
    }

    void pollRetryStatus();
    const intervalId = window.setInterval(() => {
      void pollRetryStatus();
    }, UC44_RETRY_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [feedbackState.retryStatus, matchId, readOnly, result, sessionContext]);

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

  useEffect(() => {
    const panelElement = panelRef.current;
    if (!panelElement) {
      setTimeoutModalHost(null);
      return;
    }

    const nearestPrivateLobbyCard = panelElement.closest('.private-lobby-card');
    setTimeoutModalHost(
      nearestPrivateLobbyCard instanceof HTMLElement ? nearestPrivateLobbyCard : null
    );
  }, [matchId]);

  const statusMessage = useMemo(() => {
    if (timeoutResult) {
      if (timeoutResult.outcome === 'match_ended') {
        if (timeoutResult.winnerParticipantId) {
          return `Match ended by timeout. Winner: ${timeoutResult.winnerParticipantId}.`;
        }

        return 'Match ended by timeout.';
      }

      return `${timeoutResult.participantId} was eliminated by timeout.`;
    }

    if (isResolvingTimeout) {
      return 'Resolving timeout result...';
    }

    if (requestErrorMessage) {
      return requestErrorMessage;
    }

    if (feedbackState.activeErrorGroup) {
      const firstError = Array.isArray(feedbackState.activeErrorGroup.errors)
        ? feedbackState.activeErrorGroup.errors[0]
        : null;
      if (!firstError) {
        return TURN_STATUS_COPY.rejected;
      }

      if (typeof firstError.reasonCode === 'string' && firstError.reasonCode.trim().length > 0) {
        return TURN_REASON_COPY[firstError.reasonCode] ?? firstError.message;
      }

      return firstError.message ?? TURN_STATUS_COPY.rejected;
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
  }, [
    feedbackState.activeErrorGroup,
    isResolvingTimeout,
    readOnly,
    readOnlyMessage,
    requestErrorMessage,
    result,
    timeoutResult
  ]);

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
    remainingMs: displayedRemainingMs,
    resyncState: effectiveResyncState,
    serverTimestamp: turnState?.serverTimestamp ?? new Date().toISOString(),
    statusMessage: turnState?.statusMessage ?? null,
    turnDurationSeconds: turnState?.turnDurationSeconds,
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
      const previousTurnSequence = parseTurnSequence(turnIdRef.current);
      const nextTurnSequence = parseTurnSequence(nextTurnState.turnId);
      const isTurnSequenceReset =
        typeof previousTurnSequence === 'number' &&
        typeof nextTurnSequence === 'number' &&
        nextTurnSequence < previousTurnSequence;
      const canRollbackForNewCycle =
        isTurnSequenceReset && timeoutResultRef.current?.outcome === 'match_ended';
      if (canRollbackForNewCycle) {
        timeoutResolutionTurnRef.current = null;
        setTimeoutResult(null);
        setTimeoutActionError(null);
        setPostMatchProfile(null);
        setIsLoadingPostMatchProfile(false);
      }
      setTurnState(nextTurnState);
      updateTurnId(nextTurnState.turnId, {
        allowRollback: canRollbackForNewCycle
      });
      setTurnStateSyncError(null);
      setTurnStateSyncState('idle');
      void syncTimeoutOutcome(nextTurnState);
    } catch {
      setTurnStateSyncError('Unable to refresh turn state snapshot.');
      setTurnStateSyncState('failed');
      // Keep the current UI state; polling will retry shortly.
    }
  }

  function resolveCanonicalCandidateIdFromText(submittedPlayerText: string) {
    const exactVisibleCandidate = findExactCandidateMatch(submittedPlayerText, searchResults);
    if (exactVisibleCandidate) {
      return exactVisibleCandidate.canonicalPlayerId;
    }

    for (const cachedCandidates of searchCacheRef.current.values()) {
      const exactCachedCandidate = findExactCandidateMatch(submittedPlayerText, cachedCandidates);
      if (exactCachedCandidate) {
        return exactCachedCandidate.canonicalPlayerId;
      }
    }

    return null;
  }

  async function handleSubmit({
    submittedCanonicalPlayerId,
    submittedPlayerText = submissionText
  }: {
    submittedCanonicalPlayerId?: string;
    submittedPlayerText?: string;
  } = {}) {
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
    const candidateIdFromText =
      submittedCanonicalPlayerId ??
      resolveCanonicalCandidateIdFromText(normalizedSubmissionText);

    try {
      const nextResult = await submitSubmission(
        matchId,
        {
          submissionId: nextSubmissionId,
          ...(candidateIdFromText
            ? {
                submittedCanonicalPlayerId: candidateIdFromText
              }
            : {}),
          submittedPlayerText: normalizedSubmissionText,
          turnId: turnIdRef.current
        },
        sessionContext
      );

      setSubmissionId(nextResult.kind === 'ambiguous' ? nextSubmissionId : null);
      setResult(nextResult);
      setFeedbackState((current) => applySubmissionResult(current, nextResult));

      if (nextResult.kind === 'accepted') {
        setSubmissionText('');
        setSearchResults([]);
        setFeedbackState(clearSubmissionFeedback());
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
      const nextResult = await resolveSubmissionAmbiguity(
        matchId,
        activeSubmissionId,
        {
          candidateId
        },
        sessionContext
      );

      setSubmissionId(null);
      setResult(nextResult);
      setFeedbackState((current) => applySubmissionResult(current, nextResult));

      if (nextResult.kind === 'accepted') {
        setSubmissionText('');
        setSearchResults([]);
        setFeedbackState(clearSubmissionFeedback());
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

  const showTimeoutModal =
    enableTimeoutEndgameFeedback &&
    Boolean(timeoutResult) &&
    timeoutResult?.outcome === 'match_ended';
  const isSubmissionLockedByTimeout =
    Boolean(timeoutResult) &&
    (timeoutResult?.outcome === 'match_ended' ||
      timeoutResult?.participantId === sessionContext?.participantId);
  const timeoutOutcomeView =
    timeoutResult && showTimeoutModal
      ? resolveTimeoutOutcomeForParticipant({
          participantId: sessionContext?.participantId,
          timeoutResult
        })
      : 'unknown';
  const timeoutOutcomeLabel =
    timeoutResult && showTimeoutModal ? buildTimeoutOutcomeLabel(timeoutOutcomeView) : null;
  const timeoutOutcomeToneClass =
    timeoutOutcomeView === 'win'
      ? 'turn-timeout-modal--win'
      : timeoutOutcomeView === 'loss'
        ? 'turn-timeout-modal--loss'
        : 'turn-timeout-modal--neutral';
  const oldEloValue =
    preMatchProfile?.eloRating ?? null;
  const newEloValue =
    postMatchProfile?.eloRating ?? null;
  const latestRecordProfile = postMatchProfile;
  const newRecordValue =
    latestRecordProfile
      ? `${latestRecordProfile.wins}-${latestRecordProfile.losses}`
      : null;
  const timeoutModalMarkup =
    showTimeoutModal && timeoutResult ? (
      <div
        aria-modal="true"
        className={`turn-timeout-modal-overlay ${timeoutOutcomeToneClass}`}
        data-testid="turn-timeout-modal-overlay"
        role="dialog"
      >
        <section className={`turn-timeout-modal ${timeoutOutcomeToneClass}`} data-testid="turn-timeout-modal">
          <header className="turn-timeout-modal__header">
            <p className="turn-submission-turn-eyebrow">Turn timer expired</p>
            <h3 data-testid="turn-timeout-modal-outcome">{timeoutOutcomeLabel}</h3>
            <p data-testid="turn-timeout-modal-resolution">
              Resolved at {timeoutResult.resolvedAt}
            </p>
          </header>

          <div className="turn-timeout-modal__stats">
            <article>
              <p className="turn-submission-section-label">Old ELO</p>
              <strong data-testid="turn-timeout-modal-old-elo">
                {typeof oldEloValue === 'number' ? oldEloValue : 'N/A'}
              </strong>
            </article>
            <article>
              <p className="turn-submission-section-label">New ELO</p>
              <strong data-testid="turn-timeout-modal-new-elo">
                {typeof newEloValue === 'number' ? newEloValue : 'N/A'}
              </strong>
            </article>
            <article>
              <p className="turn-submission-section-label">New Record</p>
              <strong data-testid="turn-timeout-modal-new-record">{newRecordValue ?? 'N/A'}</strong>
            </article>
          </div>

          {isLoadingPostMatchProfile ? (
            <p data-testid="turn-timeout-modal-stats-loading">Refreshing post-match profile stats...</p>
          ) : null}

          {lobbyIdForRematchAndChat && resolvedProfileSessionContext ? (
            <section className="turn-timeout-modal__chat" data-testid="turn-timeout-modal-chat">
              <p className="turn-submission-section-label">Lobby Chat</p>
              <LobbyChatPanel
                lobbyId={lobbyIdForRematchAndChat}
                sessionContext={resolvedProfileSessionContext}
              />
            </section>
          ) : null}

          {timeoutActionError ? (
            <p data-testid="turn-timeout-modal-action-error" role="alert">
              {timeoutActionError}
            </p>
          ) : null}

          <div className="turn-timeout-modal__actions">
            {onRequestRematch && lobbyIdForRematchAndChat ? (
              <button
                disabled={isRequestingRematch}
                onClick={() => {
                  void handleRequestRematchClick();
                }}
                type="button"
              >
                {isRequestingRematch ? 'Requesting Rematch...' : 'Request Rematch'}
              </button>
            ) : null}
            {onLeaveAfterMatchEnd ? (
              <button
                className="turn-timeout-modal__leave-button"
                disabled={isRequestingRematch}
                onClick={onLeaveAfterMatchEnd}
                type="button"
              >
                Leave to Home
              </button>
            ) : null}
          </div>
        </section>
      </div>
    ) : null;

  async function handleRequestRematchClick() {
    if (!onRequestRematch) {
      return;
    }

    setTimeoutActionError(null);
    setIsRequestingRematch(true);
    try {
      await onRequestRematch();
    } catch {
      setTimeoutActionError('Rematch could not be requested right now. Please try again.');
    } finally {
      setIsRequestingRematch(false);
    }
  }

  async function handleCancelSubmission() {
    if (readOnly) {
      return;
    }

    setRequestErrorMessage(null);

    if (submissionId && result?.kind === 'ambiguous' && sessionContext) {
      try {
        await cancelSubmissionRequest(matchId, submissionId, sessionContext);
      } catch (error) {
        setRequestErrorMessage(
          error instanceof Error ? error.message : 'Submission cancel failed unexpectedly.'
        );
        return;
      }
    }

    setSubmissionId(null);
    setSubmissionText('');
    setSearchResults([]);
    setResult(null);
    setFeedbackState(clearSubmissionFeedback());
  }

  return (
    <section
      aria-live="polite"
      className="turn-submission-panel"
      data-testid="turn-submission-panel"
      ref={panelRef}
    >
      <ParticipantList participants={turnIndicatorState.participants} />
      <div className="turn-submission-top-row">
        <div
          className={`turn-submission-turn-banner ${turnState?.isCurrentUsersTurn ? 'turn-submission-turn-banner--active' : 'turn-submission-turn-banner--waiting'}`}
          data-testid="turn-submission-turn-banner"
        >
          <p className="turn-submission-turn-eyebrow">Current turn</p>
          <strong data-testid="turn-submission-current-turn">{turnBannerLabel}</strong>
          <span data-testid="turn-submission-turn-id">{turnId}</span>
        </div>
        <div className="turn-submission-summary-grid turn-submission-player-grid turn-submission-player-grid--top-row">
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
        <TurnIndicator
          onRetryResync={() => {
            void refreshAfterSuccessfulStateChange();
          }}
          state={turnIndicatorState}
        />
      </div>
      {warningAlert ? (
        typeof document !== 'undefined'
          ? createPortal(
              <div className="match-transient-alert-host match-transient-alert-host--top-fixed">
                <TransientMatchAlert
                  body={warningAlert.body}
                  kind="warning"
                  testId="turn-warning-transient-alert"
                  title={warningAlert.title}
                />
              </div>,
              document.body
            )
          : (
              <div className="match-transient-alert-host match-transient-alert-host--top-fixed">
                <TransientMatchAlert
                  body={warningAlert.body}
                  kind="warning"
                  testId="turn-warning-transient-alert"
                  title={warningAlert.title}
                />
              </div>
            )
      ) : null}
      <ResyncBanner
        errorMessage={effectiveResyncError}
        onRetry={() => {
          void refreshAfterSuccessfulStateChange();
        }}
        resyncState={effectiveResyncState}
      />
      <SpectatorInputOverlay isSpectator={isSpectator} />

      {timeoutModalHost && timeoutModalMarkup
        ? createPortal(timeoutModalMarkup, timeoutModalHost)
        : timeoutModalMarkup}

      <div className="turn-submission-workspace">
        <section className="turn-submission-input-pane" data-testid="turn-submission-input-pane">
          <h3>Submit Teammate</h3>
          <label htmlFor="turn-submission-input">Player full name (player name)</label>
          <div className="turn-submission-search-field">
            <input
              aria-controls="turn-submission-suggestions"
              aria-expanded={searchResults.length > 0}
              aria-readonly={readOnly}
              autoComplete="off"
              disabled={
                readOnly ||
                isSubmitting ||
                turnState?.isCurrentUsersTurn === false ||
                isSpectator ||
                isSubmissionLockedByTimeout
              }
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
                  !isSubmissionLockedByTimeout &&
                  submissionText.trim().length > 0
                ) {
                  event.preventDefault();
                  void handleSubmit({
                    submittedPlayerText: submissionText
                  });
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
                      disabled={
                        isSubmitting ||
                        turnState?.isCurrentUsersTurn === false ||
                        isSpectator ||
                        isSubmissionLockedByTimeout
                      }
                      key={candidate.canonicalPlayerId}
                      onClick={() => {
                        setSubmissionText(candidate.displayName);
                        setSearchResults([]);
                        void handleSubmit({
                          submittedCanonicalPlayerId: candidate.canonicalPlayerId,
                          submittedPlayerText: candidate.displayName
                        });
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
                        <small className="turn-submission-suggestion-id">
                          #{formatCandidateId(candidate.canonicalPlayerId)}
                        </small>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <p data-testid="turn-submission-status">{statusMessage}</p>
          {priorOccurrenceMessage ? (
            <p data-testid="turn-submission-prior-occurrence">{priorOccurrenceMessage}</p>
          ) : null}
          {feedbackState.retryStatus ? (
            <ValidationRetryStatus
              onRetryNow={() => {
                void handleSubmit({
                  submittedPlayerText: submissionText
                });
              }}
              retryStatus={feedbackState.retryStatus}
            />
          ) : null}
          {!readOnly &&
          (submissionText.trim().length > 0 ||
            result?.kind === 'ambiguous' ||
            feedbackState.retryStatus !== null) ? (
            <button
              disabled={isSubmitting}
              onClick={() => {
                void handleCancelSubmission();
              }}
              type="button"
            >
              Cancel
            </button>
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
                    disabled={isSubmissionLockedByTimeout}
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
      </div>
    </section>
  );
}
