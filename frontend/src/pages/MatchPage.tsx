/* Purpose: Render UC-025/UC-027 rating panels plus UC-13/UC-15 in-match powerup and feedback surfaces. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CompetitiveRatingBadge } from '../components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge';
import { CompetitiveRatingWarning } from '../components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning';
import { MatchPowerupTray } from '../components/matchPowerups/MatchPowerupTray/MatchPowerupTray';
import { PowerupActivationBanner } from '../components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner';
import { PowerupFallbackNotice } from '../components/matchPowerups/PowerupFallbackNotice/PowerupFallbackNotice';
import { PowerupFeedbackBanner } from '../components/matchPowerups/PowerupFeedbackBanner/PowerupFeedbackBanner';
import { PowerupHistoryPanel } from '../components/matchPowerups/PowerupHistoryPanel/PowerupHistoryPanel';
import { PowerupInventoryBadge } from '../components/matchPowerups/PowerupInventoryBadge/PowerupInventoryBadge';
import { PowerupRecoveryBanner } from '../components/matchPowerups/PowerupRecoveryBanner/PowerupRecoveryBanner';
import { ParticipantRatingBadge } from '../components/matchRoster/ParticipantRatingBadge/ParticipantRatingBadge';
import { ParticipantRatingStatusNotice } from '../components/matchRoster/ParticipantRatingStatusNotice/ParticipantRatingStatusNotice';
import type {
  MatchParticipantRatingItem,
  MatchParticipantRatingPhase
} from '../services/matchParticipantRatings/matchParticipantRatingsApiClient';
import type { ProfileSessionContext } from '../services/profileApiClient';
import type { MatchSessionContext } from '../services/connectionValidationApi';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';
import {
  createMatchParticipantRatingsStore,
  type MatchParticipantRatingsState,
  type MatchParticipantRosterEntry
} from '../state/matchParticipantRatings/matchParticipantRatingsState';
import {
  createMatchPowerupFeedbackStore,
  type MatchPowerupFeedbackState
} from '../state/matchPowerupFeedbackStore';
import {
  createMatchPowerupStore,
  type MatchPowerupState
} from '../state/matchPowerupStore';

interface DisplayedParticipantRatingRow {
  displayName: string;
  isLoading: boolean;
  participantId: string;
  participantRating: MatchParticipantRatingItem | null;
}

export interface MatchPageProps {
  displayMode?: 'full' | 'participant_panel_only';
  matchId?: string;
  powerupFeedbackStore?: ReturnType<typeof createMatchPowerupFeedbackStore>;
  participantRatingsReconnectVersion?: number;
  participantRatingsStore?: ReturnType<typeof createMatchParticipantRatingsStore>;
  powerupStore?: ReturnType<typeof createMatchPowerupStore>;
  participantRoster?: MatchParticipantRosterEntry[];
  participantSessionContext?: MatchSessionContext | null;
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveRatingStore>;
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
  source: 'panel_open' | 'panel_refresh'
) {
  return store.loadParticipantRatings({
    matchId,
    phase,
    sessionContext,
    source
  });
}

/**
 * Render read-only self-rating visibility and the current participant-rating panel for the active match.
 */
export function MatchPage({
  displayMode = 'full',
  matchId,
  powerupFeedbackStore: providedPowerupFeedbackStore,
  participantRatingsReconnectVersion = 0,
  participantRatingsStore: providedParticipantRatingsStore,
  powerupStore: providedPowerupStore,
  participantRoster = [],
  participantSessionContext = null,
  sessionContext = null,
  store
}: MatchPageProps) {
  const ratingStore = useMemo(() => store ?? createCompetitiveRatingStore(), [store]);
  const [ratingState, setRatingState] = useState<CompetitiveRatingState>(ratingStore.getState());
  const participantRatingsStore = useMemo(
    () => providedParticipantRatingsStore ?? createMatchParticipantRatingsStore(),
    [providedParticipantRatingsStore]
  );
  const [participantRatingsState, setParticipantRatingsState] = useState<MatchParticipantRatingsState>(
    participantRatingsStore.getState()
  );
  const matchPowerupStore = useMemo(
    () => providedPowerupStore ?? createMatchPowerupStore(),
    [providedPowerupStore]
  );
  const matchPowerupFeedbackStore = useMemo(
    () => providedPowerupFeedbackStore ?? createMatchPowerupFeedbackStore(),
    [providedPowerupFeedbackStore]
  );
  const [matchPowerupState, setMatchPowerupState] = useState<MatchPowerupState>(
    matchPowerupStore.getState()
  );
  const [matchPowerupFeedbackState, setMatchPowerupFeedbackState] =
    useState<MatchPowerupFeedbackState>(matchPowerupFeedbackStore.getState());
  const rosterSignature = participantRoster
    .map((participant) => `${participant.participantId}:${participant.displayName}`)
    .join('|');
  const stableParticipantRoster = participantRoster;
  const participantSessionSignature = createSessionSignature(participantSessionContext);
  const stableParticipantSessionContextRef = useRef(participantSessionContext);
  const lastParticipantSessionSignatureRef = useRef(participantSessionSignature);
  if (lastParticipantSessionSignatureRef.current !== participantSessionSignature) {
    lastParticipantSessionSignatureRef.current = participantSessionSignature;
    stableParticipantSessionContextRef.current = participantSessionContext;
  }
  const stableParticipantSessionContext = stableParticipantSessionContextRef.current;
  const hasLoadedParticipantRatingsRef = useRef(false);
  const reconnectVersionRef = useRef(participantRatingsReconnectVersion);

  useEffect(() => ratingStore.subscribe(setRatingState), [ratingStore]);
  useEffect(
    () => participantRatingsStore.subscribe(setParticipantRatingsState),
    [participantRatingsStore]
  );
  useEffect(
    () => matchPowerupStore.subscribe(setMatchPowerupState),
    [matchPowerupStore]
  );
  useEffect(
    () => matchPowerupFeedbackStore.subscribe(setMatchPowerupFeedbackState),
    [matchPowerupFeedbackStore]
  );

  useEffect(() => {
    if (displayMode !== 'full') {
      return;
    }

    void ratingStore.loadForContext('ranked_match', sessionContext);
  }, [displayMode, ratingStore, sessionContext]);

  useEffect(
    () => () => {
      participantRatingsStore.dispose();
      matchPowerupStore.dispose();
      matchPowerupFeedbackStore.dispose();
    },
    [matchPowerupFeedbackStore, matchPowerupStore, participantRatingsStore]
  );

  useEffect(() => {
    if (!matchId) {
      return;
    }

    void loadParticipantRatingsForPhase(
      'in_match',
      participantRatingsStore,
      stableParticipantSessionContext,
      matchId,
      hasLoadedParticipantRatingsRef.current ? 'panel_refresh' : 'panel_open'
    );
    hasLoadedParticipantRatingsRef.current = true;
  }, [matchId, participantRatingsStore, rosterSignature, stableParticipantSessionContext]);

  useEffect(() => {
    if (!matchId) {
      return;
    }

    void matchPowerupStore.load({
      matchId,
      session: stableParticipantSessionContext
    });
  }, [matchId, matchPowerupStore, stableParticipantSessionContext]);

  useEffect(() => {
    if (!matchId) {
      return;
    }

    void matchPowerupFeedbackStore.loadHistory({
      matchId,
      session: stableParticipantSessionContext
    });
  }, [matchId, matchPowerupFeedbackStore, stableParticipantSessionContext]);

  useEffect(() => {
    if (!matchId || reconnectVersionRef.current === participantRatingsReconnectVersion) {
      return;
    }

    reconnectVersionRef.current = participantRatingsReconnectVersion;
    void participantRatingsStore.reloadAfterReconnect();
    void matchPowerupStore.resync({
      matchId
    });
    void matchPowerupFeedbackStore.loadReconnectSummary({
      matchId
    });
  }, [
    matchId,
    matchPowerupFeedbackStore,
    matchPowerupStore,
    participantRatingsReconnectVersion,
    participantRatingsStore
  ]);

  const canStartRankedMatch = ratingState.status === 'available' && !ratingState.rankedEntryBlocked;
  const displayedParticipants = buildDisplayedParticipantRows(
    stableParticipantRoster,
    participantRatingsState
  );
  const powerupTargets = stableParticipantRoster
    .filter((participant) => participant.participantId !== matchPowerupState.participantId)
    .map((participant) => ({
      label: participant.displayName,
      participantId: participant.participantId
    }));
  const selectedPowerup =
    matchPowerupState.powerups.find(
      (powerup) => powerup.powerupId === matchPowerupState.selectedPowerupId
    ) ?? null;
  const showCompetitiveRatingSummary = displayMode === 'full';

  return (
    <section className="match-page" data-testid="match-page">
      {showCompetitiveRatingSummary ? (
        <>
          <header>
            <h1>Active Match Rating Visibility</h1>
            <p>
              This view shows a server-authoritative, read-only projection of your current rating
              and the current participant-rating context for this match.
            </p>
          </header>

          {ratingState.status === 'available' &&
          typeof ratingState.eloRating === 'number' &&
          typeof ratingState.initializedAt === 'string' ? (
            <CompetitiveRatingBadge
              context="ranked_match"
              eloRating={ratingState.eloRating}
              initializedAt={ratingState.initializedAt}
              mode={ratingState.ensureStatus ?? 'existing_rating'}
            />
          ) : (
            <CompetitiveRatingWarning
              code={
                ratingState.status === 'guest_restricted' || ratingState.status === 'access_denied'
                  ? 'account_required'
                  : 'temporary_unavailable'
              }
              message={
                ratingState.message ??
                'Competitive rating is unavailable in this match context until ensure succeeds.'
              }
              rankedEntryBlocked={ratingState.rankedEntryBlocked}
            />
          )}

          <button disabled={!canStartRankedMatch} type="button">
            {canStartRankedMatch ? 'Start Ranked Match' : 'Ranked Match Unavailable'}
          </button>
        </>
      ) : null}

      {matchId ? (
        <>
          <section data-testid="match-powerups-panel">
            <PowerupActivationBanner banner={matchPowerupState.banner} />
            {selectedPowerup ? (
              <PowerupInventoryBadge
                lastOutcome={selectedPowerup.lastOutcome ?? null}
                powerupLabel={selectedPowerup.displayName}
                remainingUses={selectedPowerup.remainingUses}
              />
            ) : null}
            <PowerupRecoveryBanner
              message={
                matchPowerupState.lastActivationOutcome === 'rolled_back_after_failure'
                  ? matchPowerupState.banner?.message ?? null
                  : null
              }
            />
            <PowerupFeedbackBanner
              feedback={matchPowerupFeedbackState.latestExplicitFeedback}
              reconnectSummaries={matchPowerupFeedbackState.reconnectSummaries}
            />
            <PowerupFallbackNotice notice={matchPowerupFeedbackState.fallbackNotice} />
            <PowerupHistoryPanel entries={matchPowerupFeedbackState.feedbackHistory} />
            <MatchPowerupTray
              activationInFlight={matchPowerupState.activationInFlight}
              matchStateAllowsPowerups={matchPowerupState.matchStateAllowsPowerups}
              onActivate={() => {
                void matchPowerupStore.activateSelectedPowerup({
                  matchId
                });
              }}
              onSelectPowerup={(powerupId) => {
                matchPowerupStore.selectPowerup(powerupId);
              }}
              onSelectTarget={(participantId) => {
                matchPowerupStore.selectTargetParticipant(participantId);
              }}
              powerups={matchPowerupState.powerups}
              selectedPowerupId={matchPowerupState.selectedPowerupId}
              selectedTargetParticipantId={matchPowerupState.selectedTargetParticipantId}
              targets={powerupTargets}
            />
          </section>

          <section data-testid="match-participant-ratings-panel">
            <header>
              <h2>Participant Ratings</h2>
              <p>
                Exact opponent ELO appears only in ranked matches. Other participants may appear as
                provisional or unrated, rating hidden, or temporarily unavailable while refresh
                completes.
              </p>
            </header>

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
              <ol data-testid="match-participant-ratings">
                {displayedParticipants.map((participant) => (
                  <li
                    data-testid={`match-participant-rating-row-${participant.participantId}`}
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
        </>
      ) : null}
    </section>
  );
}
