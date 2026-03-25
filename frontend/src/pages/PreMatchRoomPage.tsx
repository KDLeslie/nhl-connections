/* Purpose: Render the UC-027 pre-match roster surface with participant-rating loading, exact, provisional, hidden, and retry states. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ParticipantRatingBadge } from '../components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge';
import { ParticipantRatingStatusNotice } from '../components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice';
import type {
  MatchParticipantRatingItem,
  MatchParticipantRatingPhase
} from '../services/matchParticipantRatings/matchParticipantRatingsApiClient';
import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  createMatchParticipantRatingsStore,
  type MatchParticipantRatingsState,
  type MatchParticipantRosterEntry
} from '../state/matchParticipantRatings/matchParticipantRatingsState';

interface DisplayedParticipantRatingRow {
  displayName: string;
  isLoading: boolean;
  participantId: string;
  participantRating: MatchParticipantRatingItem | null;
}

export interface PreMatchRoomPageProps {
  matchId: string;
  participantRoster?: MatchParticipantRosterEntry[];
  sessionContext?: MatchSessionContext | null;
  store?: ReturnType<typeof createMatchParticipantRatingsStore>;
}

function createUnavailableParticipantRating(
  participant: MatchParticipantRosterEntry
): MatchParticipantRatingItem {
  return {
    displayName: participant.displayName,
    exactEloRating: null,
    participantId: participant.participantId,
    policyReason: 'retrieval_temporarily_unavailable',
    ratingState: 'temporarily_unavailable',
    stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE'
  };
}

function buildDisplayedParticipantRows(
  participantRoster: MatchParticipantRosterEntry[],
  ratingState: MatchParticipantRatingsState
): DisplayedParticipantRatingRow[] {
  const fallbackRoster =
    participantRoster.length > 0
      ? participantRoster
      : ratingState.participants.map((participant) => ({
          displayName: participant.displayName,
          participantId: participant.participantId
        }));

  if (ratingState.panelState === 'loading') {
    return fallbackRoster.map((participant) => ({
      displayName: participant.displayName,
      isLoading: true,
      participantId: participant.participantId,
      participantRating: null
    }));
  }

  if (ratingState.panelState === 'temporary_unavailable') {
    return fallbackRoster.map((participant) => ({
      displayName: participant.displayName,
      isLoading: false,
      participantId: participant.participantId,
      participantRating: createUnavailableParticipantRating(participant)
    }));
  }

  const participantRatingsById = new Map(
    ratingState.participants.map((participant) => [participant.participantId, participant])
  );

  return fallbackRoster.map((participant) => ({
    displayName: participant.displayName,
    isLoading: !participantRatingsById.has(participant.participantId),
    participantId: participant.participantId,
    participantRating: participantRatingsById.get(participant.participantId) ?? null
  }));
}

function createSessionSignature(sessionContext: MatchSessionContext | null) {
  if (!sessionContext) {
    return 'none';
  }

  if (sessionContext.playerType === 'registered_user') {
    return `registered:${sessionContext.sessionId}:${sessionContext.participantId}`;
  }

  return `guest:${sessionContext.guestSessionId}:${sessionContext.participantId}`;
}

function loadParticipantRatingsForPhase(
  phase: MatchParticipantRatingPhase,
  store: ReturnType<typeof createMatchParticipantRatingsStore>,
  sessionContext: MatchSessionContext | null,
  matchId: string,
  source: 'panel_refresh' | 'roster_open'
) {
  return store.loadParticipantRatings({
    matchId,
    phase,
    sessionContext,
    source
  });
}

/**
 * Render the pre-match roster and participant-rating context before a match begins.
 */
export function PreMatchRoomPage({
  matchId,
  participantRoster = [],
  sessionContext = null,
  store
}: PreMatchRoomPageProps) {
  const participantRatingsStore = useMemo(
    () => store ?? createMatchParticipantRatingsStore(),
    [store]
  );
  const [participantRatingsState, setParticipantRatingsState] = useState<MatchParticipantRatingsState>(
    participantRatingsStore.getState()
  );
  const rosterSignature = participantRoster
    .map((participant) => `${participant.participantId}:${participant.displayName}`)
    .join('|');
  const stableParticipantRoster = participantRoster;
  const sessionSignature = createSessionSignature(sessionContext);
  const stableSessionContextRef = useRef(sessionContext);
  const lastSessionSignatureRef = useRef(sessionSignature);
  if (lastSessionSignatureRef.current !== sessionSignature) {
    lastSessionSignatureRef.current = sessionSignature;
    stableSessionContextRef.current = sessionContext;
  }
  const stableSessionContext = stableSessionContextRef.current;
  const hasLoadedRef = useRef(false);

  useEffect(
    () => participantRatingsStore.subscribe(setParticipantRatingsState),
    [participantRatingsStore]
  );

  useEffect(
    () => () => {
      participantRatingsStore.dispose();
    },
    [participantRatingsStore]
  );

  useEffect(() => {
    void loadParticipantRatingsForPhase(
      'pre_match',
      participantRatingsStore,
      stableSessionContext,
      matchId,
      hasLoadedRef.current ? 'panel_refresh' : 'roster_open'
    );
    hasLoadedRef.current = true;
  }, [matchId, participantRatingsStore, rosterSignature, stableSessionContext]);

  const displayedParticipants = buildDisplayedParticipantRows(
    stableParticipantRoster,
    participantRatingsState
  );

  return (
    <section data-testid="pre-match-room-page">
      <header>
        <h1>Pre-Match Participant Ratings</h1>
        <p>Review opponent skill context before the match begins.</p>
      </header>

      <p>
        Exact ELO appears only in ranked rooms. Other participants may appear as provisional or
        unrated, rating hidden, or temporarily unavailable while refresh completes.
      </p>

      <ParticipantRatingStatusNotice
        manualRetryAvailable={participantRatingsState.manualRetryAvailable}
        message={participantRatingsState.message}
        nextAutoRetrySeconds={participantRatingsState.nextAutoRetrySeconds}
        onManualRetry={() => {
          void participantRatingsStore.retry();
        }}
        panelState={participantRatingsState.panelState}
        visibilityPolicy={participantRatingsState.visibilityPolicy}
      />

      {participantRatingsState.panelState !== 'access_denied' ? (
        <ol data-testid="pre-match-participant-ratings">
          {displayedParticipants.map((participant) => (
            <li
              data-testid={`pre-match-participant-rating-row-${participant.participantId}`}
              key={participant.participantId}
            >
              <span>{participant.displayName}</span>{' '}
              <ParticipantRatingBadge
                isLoading={participant.isLoading}
                participantRating={participant.participantRating}
              />
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
