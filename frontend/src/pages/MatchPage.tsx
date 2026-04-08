/* Purpose: Render UC-025/UC-027 rating panels plus UC-13/UC-15/UC-16 in-match powerup and opponent-usage feedback surfaces. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CompetitiveRatingBadge } from '../components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge';
import { CompetitiveRatingWarning } from '../components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning';
import { TransientMatchAlert } from '../components/matchAlerts/TransientMatchAlert/TransientMatchAlert';
import { MatchPowerupTray } from '../components/matchPowerups/MatchPowerupTray/MatchPowerupTray';
import { ListTeamsPowerupPopup } from '../components/matchPowerups/ListTeamsPowerupPopup/ListTeamsPowerupPopup';
import { OpponentPowerupFallbackNotice } from '../components/matchPowerups/OpponentPowerupFallbackNotice/OpponentPowerupFallbackNotice';
import { OpponentPowerupNotice } from '../components/matchPowerups/OpponentPowerupNotice/OpponentPowerupNotice';
import { OpponentPowerupSummary } from '../components/matchPowerups/OpponentPowerupSummary/OpponentPowerupSummary';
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
import { connectMatchPowerupRealtimeClient } from '../services/matchPowerupRealtimeClient';
import { connectTurnStateWebSocket } from '../services/turnStateWebSocket';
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
  createOpponentPowerupUsageStore,
  type OpponentPowerupUsageState
} from '../state/opponentPowerupUsageStore';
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
  opponentPowerupUsageStore?: ReturnType<typeof createOpponentPowerupUsageStore>;
  powerupAlertDismissMs?: number;
  powerupFeedbackStore?: ReturnType<typeof createMatchPowerupFeedbackStore>;
  participantRatingsReconnectVersion?: number;
  participantRatingsStore?: ReturnType<typeof createMatchParticipantRatingsStore>;
  powerupStore?: ReturnType<typeof createMatchPowerupStore>;
  participantRoster?: MatchParticipantRosterEntry[];
  participantSessionContext?: MatchSessionContext | null;
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveRatingStore>;
}

function toVisibilityPolicyMessage(
  visibilityPolicy: MatchParticipantRatingsState['visibilityPolicy']
): string | null {
  if (visibilityPolicy === 'non_ranked_rating_hidden') {
    return 'This is a non-ranked match, so exact ELO values are hidden for all participants.';
  }

  if (visibilityPolicy === 'privacy_restricted_rating_hidden') {
    return 'Rating visibility is restricted for this match, so exact ELO values are hidden.';
  }

  return null;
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

function buildBlockTargetOptions(listTeamsResult: MatchPowerupState['listTeamsResult']) {
  if (!listTeamsResult) {
    return {
      team: [],
      year: []
    };
  }

  const teamOptions = new Set<string>();
  const yearOptions = new Set<string>();

  listTeamsResult.teams.forEach((entry) => {
    const teamLabel = entry.teamDisplayName ?? entry.teamId;
    if (teamLabel) {
      teamOptions.add(teamLabel);
    }

    const seasonYears = entry.seasonLabel.match(/\d{4}/gu) ?? [];
    seasonYears.forEach((year) => {
      yearOptions.add(year);
    });
  });

  return {
    team: Array.from(teamOptions).sort((left, right) => left.localeCompare(right)),
    year: Array.from(yearOptions).sort((left, right) => Number(right) - Number(left))
  };
}

function buildGlobalBlockTargetOptions(blockTargetCatalog: MatchPowerupState['blockTargetCatalog']) {
  if (!blockTargetCatalog) {
    return null;
  }

  return {
    team: blockTargetCatalog.teamOptions,
    year: blockTargetCatalog.yearOptions
  };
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

function formatPowerupName(powerupId: string) {
  if (powerupId === 'skip') {
    return 'Skip';
  }

  if (powerupId === 'double_down') {
    return 'Double Down';
  }

  if (powerupId === 'list_teams') {
    return 'List Teams';
  }

  if (powerupId === 'steal') {
    return 'Steal';
  }

  if (powerupId === 'block') {
    return 'Block';
  }

  if (powerupId === 'speed_up') {
    return 'Speed Up';
  }

  if (powerupId === 'add_time') {
    return 'Add Time';
  }

  return powerupId;
}

function resolveActorLabel({
  actorDisplayName,
  actorId,
  currentParticipantId,
  participantNameById,
  unknownLabel
}: {
  actorDisplayName?: string | null;
  actorId: string | null;
  currentParticipantId: string | null;
  participantNameById: Map<string, string>;
  unknownLabel: string;
}) {
  if (typeof actorDisplayName === 'string' && actorDisplayName.trim().length > 0) {
    if (currentParticipantId && actorId && actorId === currentParticipantId) {
      return 'You';
    }

    return actorDisplayName.trim();
  }

  if (!actorId) {
    return unknownLabel;
  }

  if (currentParticipantId && actorId === currentParticipantId) {
    return 'You';
  }

  return participantNameById.get(actorId) ?? actorId;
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
  opponentPowerupUsageStore: providedOpponentPowerupUsageStore,
  powerupAlertDismissMs = 3000,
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
  const opponentPowerupUsageStore = useMemo(
    () => providedOpponentPowerupUsageStore ?? createOpponentPowerupUsageStore(),
    [providedOpponentPowerupUsageStore]
  );
  const [matchPowerupState, setMatchPowerupState] = useState<MatchPowerupState>(
    matchPowerupStore.getState()
  );
  const [matchPowerupFeedbackState, setMatchPowerupFeedbackState] =
    useState<MatchPowerupFeedbackState>(matchPowerupFeedbackStore.getState());
  const [opponentPowerupUsageState, setOpponentPowerupUsageState] =
    useState<OpponentPowerupUsageState>(opponentPowerupUsageStore.getState());
  const [powerupAlert, setPowerupAlert] = useState<{ body: string; id: string; title: string } | null>(
    null
  );
  const powerupAlertTimeoutRef = useRef<number | null>(null);
  const lastShownUsageAlertIdRef = useRef<string | null>(null);
  const lastShownFeedbackAlertIdRef = useRef<string | null>(null);
  const [listTeamsAnchorSlotId, setListTeamsAnchorSlotId] = useState<string | null>(null);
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
  useEffect(
    () => opponentPowerupUsageStore.subscribe(setOpponentPowerupUsageState),
    [opponentPowerupUsageStore]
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
      opponentPowerupUsageStore.dispose();
    },
    [
      matchPowerupFeedbackStore,
      matchPowerupStore,
      opponentPowerupUsageStore,
      participantRatingsStore
    ]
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

    let cancelled = false;
    void (async () => {
      await matchPowerupStore.load({
        matchId,
        session: stableParticipantSessionContext
      });
      if (cancelled) {
        return;
      }

      await matchPowerupFeedbackStore.loadHistory({
        matchId,
        session: stableParticipantSessionContext
      });
      if (cancelled) {
        return;
      }

      await opponentPowerupUsageStore.loadReviewRecords({
        matchId,
        session: stableParticipantSessionContext
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [
    matchId,
    matchPowerupFeedbackStore,
    matchPowerupStore,
    opponentPowerupUsageStore,
    stableParticipantSessionContext
  ]);

  useEffect(() => {
    if (!matchId || !stableParticipantSessionContext) {
      return;
    }

    const connection = connectMatchPowerupRealtimeClient({
      matchId,
      onEvent(event) {
        if (event.eventType === 'powerup_feedback') {
          matchPowerupFeedbackStore.applyRealtimeEvent(event);
          return;
        }

        if (event.eventType === 'opponent_powerup_usage') {
          opponentPowerupUsageStore.applyRealtimeEvent(event);
          return;
        }

        matchPowerupStore.applyRealtimeEvent(event);
      },
      sessionContext: stableParticipantSessionContext
    });

    return () => {
      connection.close();
    };
  }, [
    matchId,
    matchPowerupFeedbackStore,
    matchPowerupStore,
    opponentPowerupUsageStore,
    stableParticipantSessionContext
  ]);

  useEffect(() => {
    if (!matchId || !stableParticipantSessionContext) {
      return;
    }

    let lastObservedTurnId: string | null = null;
    const connection = connectTurnStateWebSocket({
      matchId,
      onOpen() {
        lastObservedTurnId = null;
      },
      onEvent(event) {
        if (event.eventType !== 'match.turn.state') {
          return;
        }

        if (lastObservedTurnId === event.payload.turnId) {
          return;
        }
        lastObservedTurnId = event.payload.turnId;

        void matchPowerupStore.load({
          matchId,
          session: stableParticipantSessionContext
        });
      },
      sessionContext: stableParticipantSessionContext
    });

    return () => {
      connection.close();
    };
  }, [matchId, matchPowerupStore, stableParticipantSessionContext]);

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
    void opponentPowerupUsageStore.loadReconnectSummary({
      matchId
    });
  }, [
    matchId,
    matchPowerupFeedbackStore,
    matchPowerupStore,
    opponentPowerupUsageStore,
    participantRatingsReconnectVersion,
    participantRatingsStore
  ]);

  const canStartRankedMatch = ratingState.status === 'available' && !ratingState.rankedEntryBlocked;
  const displayedParticipants = buildDisplayedParticipantRows(
    stableParticipantRoster,
    participantRatingsState
  );
  const participantNameById = useMemo(
    () => {
      const participantNameLookupSource =
        stableParticipantRoster.length > 0
          ? stableParticipantRoster
          : Array.isArray(participantRatingsState.participants)
            ? participantRatingsState.participants
            : [];

      return new Map(
        participantNameLookupSource.map((participant) => [participant.participantId, participant.displayName])
      );
    },
    [stableParticipantRoster, participantRatingsState.participants]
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
  const listTeamsPowerup =
    matchPowerupState.powerups.find((powerup) => powerup.powerupId === 'list_teams') ?? null;
  const listTeamsConsumed = listTeamsPowerup?.lastOutcome === 'consumed';
  const listTeamsActivationInFlight =
    matchPowerupState.activationInFlight && matchPowerupState.selectedPowerupId === 'list_teams';
  const shouldShowListTeamsPanel =
    listTeamsConsumed || listTeamsActivationInFlight;
  const blockTargetOptions =
    buildGlobalBlockTargetOptions(matchPowerupState.blockTargetCatalog) ??
    buildBlockTargetOptions(matchPowerupState.listTeamsResult);
  const showCompetitiveRatingSummary = displayMode === 'full';
  useEffect(() => {
    return () => {
      if (powerupAlertTimeoutRef.current !== null) {
        window.clearTimeout(powerupAlertTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const usageNotice = opponentPowerupUsageState.latestNotice;
    if (!usageNotice) {
      return;
    }

    if (lastShownUsageAlertIdRef.current === usageNotice.usageOutcomeId) {
      return;
    }
    lastShownUsageAlertIdRef.current = usageNotice.usageOutcomeId;

    if (powerupAlertTimeoutRef.current !== null) {
      window.clearTimeout(powerupAlertTimeoutRef.current);
    }

    const powerupName = formatPowerupName(usageNotice.powerupId);
    const actorLabel = resolveActorLabel({
      actorDisplayName: usageNotice.initiatingParticipantDisplayName,
      actorId: usageNotice.initiatingParticipantId,
      currentParticipantId: stableParticipantSessionContext?.participantId ?? null,
      participantNameById,
      unknownLabel: 'Opponent'
    });
    setPowerupAlert({
      body: `Outcome: ${usageNotice.effectSummary}`,
      id: usageNotice.usageOutcomeId,
      title: `${actorLabel} used ${powerupName}`
    });

    powerupAlertTimeoutRef.current = window.setTimeout(() => {
      setPowerupAlert(null);
      powerupAlertTimeoutRef.current = null;
    }, powerupAlertDismissMs);
  }, [
    opponentPowerupUsageState.latestNotice,
    participantNameById,
    powerupAlertDismissMs,
    stableParticipantSessionContext?.participantId
  ]);

  useEffect(() => {
    const latestFeedbackEntry =
      matchPowerupFeedbackState.feedbackHistory.at(-1) ?? null;
    if (!latestFeedbackEntry) {
      return;
    }

    if (lastShownFeedbackAlertIdRef.current === latestFeedbackEntry.feedbackOutcomeId) {
      return;
    }
    lastShownFeedbackAlertIdRef.current = latestFeedbackEntry.feedbackOutcomeId;

    if (powerupAlertTimeoutRef.current !== null) {
      window.clearTimeout(powerupAlertTimeoutRef.current);
    }

    const explicitFeedback = matchPowerupFeedbackState.latestExplicitFeedback;
    const isSameFeedbackAsHistory =
      explicitFeedback?.feedbackOutcomeId === latestFeedbackEntry.feedbackOutcomeId;
    const powerupName = formatPowerupName(latestFeedbackEntry.powerupId);
    const actorId = isSameFeedbackAsHistory
      ? explicitFeedback?.initiatingParticipantId ?? latestFeedbackEntry.initiatingParticipantId
      : latestFeedbackEntry.initiatingParticipantId;
    const actorLabel = resolveActorLabel({
      actorDisplayName: isSameFeedbackAsHistory
        ? explicitFeedback?.initiatingParticipantDisplayName ??
          latestFeedbackEntry.initiatingParticipantDisplayName
        : latestFeedbackEntry.initiatingParticipantDisplayName,
      actorId,
      currentParticipantId: stableParticipantSessionContext?.participantId ?? null,
      participantNameById,
      unknownLabel: 'Unknown player'
    });
    const title = `${actorLabel} used ${powerupName}`;
    const body = isSameFeedbackAsHistory
      ? (explicitFeedback?.effectSummary
          ? `Outcome: ${explicitFeedback.effectSummary}`
          : `Outcome: ${latestFeedbackEntry.historySummary}`)
      : `Outcome: ${latestFeedbackEntry.historySummary}`;

    setPowerupAlert({
      body,
      id: latestFeedbackEntry.feedbackOutcomeId,
      title
    });

    powerupAlertTimeoutRef.current = window.setTimeout(() => {
      setPowerupAlert(null);
      powerupAlertTimeoutRef.current = null;
    }, powerupAlertDismissMs);
  }, [
    matchPowerupFeedbackState.feedbackHistory,
    matchPowerupFeedbackState.latestExplicitFeedback,
    participantNameById,
    powerupAlertDismissMs,
    stableParticipantSessionContext?.participantId
  ]);

  useEffect(() => {
    if (!shouldShowListTeamsPanel) {
      setListTeamsAnchorSlotId(null);
      return;
    }

    if (typeof document === 'undefined') {
      return;
    }

    if (listTeamsAnchorSlotId) {
      const existingAnchor = document.getElementById(listTeamsAnchorSlotId);
      if (existingAnchor) {
        return;
      }
    }

    const allSlots = Array.from(
      document.querySelectorAll<HTMLElement>('[data-testid="chain-entry-attachment-slot"]')
    );
    if (allSlots.length === 0) {
      return;
    }

    const currentPlayerId = matchPowerupState.listTeamsResult?.currentPlayerId ?? null;
    const matchingSlots = currentPlayerId
      ? allSlots.filter((slot) => slot.dataset.chainPlayerId === currentPlayerId)
      : allSlots;
    const anchoredSlot =
      matchingSlots.find((slot) => slot.dataset.chainEntryNewest === 'true') ??
      matchingSlots.at(-1) ??
      null;

    if (anchoredSlot?.id) {
      setListTeamsAnchorSlotId(anchoredSlot.id);
    }
  }, [
    listTeamsAnchorSlotId,
    matchPowerupState.listTeamsResult?.currentPlayerId,
    matchPowerupState.listTeamsResult?.generatedAt,
    shouldShowListTeamsPanel
  ]);

  const listTeamsPopupTargetId = listTeamsAnchorSlotId;
  const listTeamsPopupTarget =
    typeof document !== 'undefined' && listTeamsPopupTargetId
      ? document.getElementById(listTeamsPopupTargetId)
      : null;
  const listTeamsPopup = (
    <ListTeamsPowerupPopup
      listTeamsResult={shouldShowListTeamsPanel ? matchPowerupState.listTeamsResult : null}
      selectedPowerupId={selectedPowerup?.powerupId ?? null}
    />
  );

  return (
    <section className="match-page" data-testid="match-page">
      {powerupAlert ? (
        typeof document !== 'undefined'
          ? createPortal(
              <div className="match-transient-alert-host match-transient-alert-host--top-fixed">
                <TransientMatchAlert
                  body={powerupAlert.body}
                  testId="match-powerup-transient-alert"
                  title={powerupAlert.title}
                />
              </div>,
              document.body
            )
          : (
              <div className="match-transient-alert-host match-transient-alert-host--top-fixed">
                <TransientMatchAlert
                  body={powerupAlert.body}
                  testId="match-powerup-transient-alert"
                  title={powerupAlert.title}
                />
              </div>
            )
      ) : null}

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
          {listTeamsPopupTarget ? createPortal(listTeamsPopup, listTeamsPopupTarget) : null}

          <section className="match-powerups-panel" data-testid="match-powerups-panel">
            <div className="match-powerups-panel__feed">
              <PowerupActivationBanner banner={matchPowerupState.banner} />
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
              {!listTeamsPopupTarget ? listTeamsPopup : null}
              <OpponentPowerupNotice
                notice={opponentPowerupUsageState.latestNotice}
                orderedNotices={opponentPowerupUsageState.orderedNotices}
              />
              <OpponentPowerupSummary
                reviewRecords={opponentPowerupUsageState.reviewRecords}
                summaries={opponentPowerupUsageState.reconnectSummaries}
              />
              <OpponentPowerupFallbackNotice notice={opponentPowerupUsageState.fallbackNotice} />
              <PowerupHistoryPanel entries={matchPowerupFeedbackState.feedbackHistory} />
            </div>

            <aside className="match-powerups-panel__rail" data-testid="match-powerups-panel-rail">
              {selectedPowerup ? (
                <PowerupInventoryBadge
                  lastOutcome={selectedPowerup.lastOutcome ?? null}
                  powerupLabel={selectedPowerup.displayName}
                  remainingUses={selectedPowerup.remainingUses}
                />
              ) : null}
              <MatchPowerupTray
                activationInFlight={matchPowerupState.activationInFlight}
                blockTargetOptions={blockTargetOptions}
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
            </aside>
          </section>

          <section data-testid="match-participant-ratings-panel">
            <header>
              <h2>Participant Ratings</h2>
              <p>
                Participant ratings show each user&apos;s current ELO when available. Players without
                an established rating may appear as provisional or unrated, and temporary refresh
                issues may briefly mark ratings unavailable.
              </p>
              {toVisibilityPolicyMessage(participantRatingsState.visibilityPolicy) ? (
                <p data-testid="match-participant-ratings-visibility-policy-message">
                  {toVisibilityPolicyMessage(participantRatingsState.visibilityPolicy)}
                </p>
              ) : null}
            </header>

            <ParticipantRatingStatusNotice
              manualRetryAvailable={participantRatingsState.manualRetryAvailable}
              message={participantRatingsState.message}
              nextAutoRetrySeconds={participantRatingsState.nextAutoRetrySeconds}
              onManualRetry={() => {
                void participantRatingsStore.retry();
              }}
              panelState={participantRatingsState.panelState}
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
