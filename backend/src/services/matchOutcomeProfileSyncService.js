/* Purpose: Apply completed timeout match outcomes to registered and guest profile stats. */
import { randomUUID } from 'node:crypto';
import { DEFAULT_MATCHMAKING_ELO } from '../models/profileSummaryModel.js';
import { resolveRegisteredPlayerDisplayName } from './registeredPlayerDisplayName.js';

const ELO_K_FACTOR = 32;
const GUEST_RECENT_GAME_LIMIT = 20;

function toFiniteNumber(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function toNonNegativeInteger(value, fallback = 0) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function buildOutcome({ participantId, winnerParticipantId }) {
  if (!winnerParticipantId) {
    return 'unknown';
  }

  return participantId === winnerParticipantId ? 'win' : 'loss';
}

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + (10 ** ((opponentRating - playerRating) / 400)));
}

function calculateTwoPlayerRatings({
  leftParticipantId,
  leftRating,
  rightParticipantId,
  rightRating,
  winnerParticipantId
}) {
  const leftScore =
    winnerParticipantId === null
      ? 0.5
      : winnerParticipantId === leftParticipantId
        ? 1
        : 0;
  const rightScore = winnerParticipantId === null ? 0.5 : 1 - leftScore;
  const leftExpected = calculateExpectedScore(leftRating, rightRating);
  const rightExpected = calculateExpectedScore(rightRating, leftRating);
  const leftDelta = Math.round(ELO_K_FACTOR * (leftScore - leftExpected));
  const rightDelta = Math.round(ELO_K_FACTOR * (rightScore - rightExpected));

  return {
    [leftParticipantId]: {
      afterRating: Math.max(0, Math.round(leftRating + leftDelta)),
      beforeRating: Math.round(leftRating),
      delta: leftDelta
    },
    [rightParticipantId]: {
      afterRating: Math.max(0, Math.round(rightRating + rightDelta)),
      beforeRating: Math.round(rightRating),
      delta: rightDelta
    }
  };
}

/**
 * Create profile sync service for completed timeout outcomes.
 * @param {{
 *   clock: { now: () => Date },
 *   guestSessionModel: ReturnType<import('../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   playerCompetitiveProfileModel: ReturnType<import('../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   playerMatchHistoryModel: ReturnType<import('../models/player-match-history.js').createPlayerMatchHistoryModel>
 * }} options
 */
export function createMatchOutcomeProfileSyncService({
  clock,
  guestSessionModel,
  lobbyRepository,
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  playerCompetitiveProfileModel,
  playerMatchHistoryModel
}) {
  function getDisplayLabelByParticipant(matchId) {
    const lobby = lobbyRepository.getLobby(matchId);
    if (!lobby) {
      return new Map();
    }

    return new Map(
      (Array.isArray(lobby.participants) ? lobby.participants : []).map((participant) => [
        participant.participantId,
        participant.playerLabel
      ])
    );
  }

  function readGuestRating(guestSessionId) {
    const session = guestSessionModel.findById(guestSessionId);
    const guestProfile = session?.playerState?.sessionCompetitiveProfile;
    return toFiniteNumber(guestProfile?.eloRating, DEFAULT_MATCHMAKING_ELO);
  }

  function ensureRegisteredProfile(accountId, initializedAt) {
    const existingProfile = playerCompetitiveProfileModel.findByAccountId(accountId);
    if (existingProfile) {
      return existingProfile;
    }

    try {
      return playerCompetitiveProfileModel.create({
        accountId,
        eloRating: DEFAULT_MATCHMAKING_ELO,
        initializedAt,
        matchHistoryEnabled: true,
        profileId: `profile-${randomUUID()}`
      });
    } catch {
      return playerCompetitiveProfileModel.findByAccountId(accountId);
    }
  }

  function buildOpponentLabel({
    displayLabelByParticipant,
    fallbackLabel,
    participants,
    selfParticipantId
  }) {
    const opponent = participants.find((participant) => participant.participantId !== selfParticipantId) ?? null;
    if (!opponent) {
      return fallbackLabel;
    }

    return (
      displayLabelByParticipant.get(opponent.participantId) ??
      (opponent.accountId
        ? resolveRegisteredPlayerDisplayName({
            accountId: opponent.accountId,
            fallback: fallbackLabel,
            playerAccountModel
          })
        : fallbackLabel)
    );
  }

  function appendGuestMatchResult({
    afterRating,
    guestSessionId,
    matchId,
    opponentLabel,
    outcome,
    playedAt
  }) {
    guestSessionModel.update(guestSessionId, (session) => {
      if (!session?.playerState) {
        return session;
      }

      const existingProfile = session.playerState.sessionCompetitiveProfile ?? {
        eloRating: DEFAULT_MATCHMAKING_ELO,
        losses: 0,
        recentGames: [],
        wins: 0
      };
      const previousGames = Array.isArray(existingProfile.recentGames)
        ? existingProfile.recentGames
        : [];
      const recentGames = [
        {
          gameId: `${matchId}:${guestSessionId}:${randomUUID()}`,
          opponentLabel,
          outcome,
          playedAt
        },
        ...previousGames
      ].slice(0, GUEST_RECENT_GAME_LIMIT);

      return {
        ...session,
        lastActivityAt: playedAt,
        playerState: {
          ...session.playerState,
          sessionCompetitiveProfile: {
            eloRating: afterRating,
            losses:
              outcome === 'loss'
                ? toNonNegativeInteger(existingProfile.losses) + 1
                : toNonNegativeInteger(existingProfile.losses),
            recentGames,
            wins:
              outcome === 'win'
                ? toNonNegativeInteger(existingProfile.wins) + 1
                : toNonNegativeInteger(existingProfile.wins)
          },
          updatedAt: playedAt
        }
      };
    });
  }

  return {
    applyCompletedMatchOutcome({ match, resolvedAt, winnerParticipantId }) {
      const matchMode =
        typeof match?.matchMode === 'string' && match.matchMode.trim().length > 0
          ? match.matchMode
          : 'ranked';
      const isRankedMatch = matchMode === 'ranked';
      const activeParticipants = (Array.isArray(match?.participants) ? match.participants : [])
        .filter((participant) => participant.role !== 'spectator');
      const isRankedMatch = match?.matchMode === 'ranked';

      if (activeParticipants.length === 0) {
        return {
          updatedParticipantCount: 0
        };
      }

      const defaultTimestamp = clock.now().toISOString();
      const playedAt =
        typeof resolvedAt === 'string' && resolvedAt.trim().length > 0
          ? resolvedAt
          : defaultTimestamp;
      const displayLabelByParticipant = getDisplayLabelByParticipant(match.matchId);

      const ratingsByParticipantId = new Map();
      activeParticipants.forEach((participant) => {
        if (participant.accountId) {
          const profile = ensureRegisteredProfile(participant.accountId, playedAt);
          ratingsByParticipantId.set(
            participant.participantId,
            toFiniteNumber(profile?.eloRating, DEFAULT_MATCHMAKING_ELO)
          );
          return;
        }

        if (participant.guestSessionId) {
          ratingsByParticipantId.set(
            participant.participantId,
            readGuestRating(participant.guestSessionId)
          );
        }
      });

      const ratingByParticipantUpdate = {};
      if (isRankedMatch && activeParticipants.length === 2) {
        const [left, right] = activeParticipants;
        Object.assign(
          ratingByParticipantUpdate,
          calculateTwoPlayerRatings({
            leftParticipantId: left.participantId,
            leftRating: ratingsByParticipantId.get(left.participantId) ?? DEFAULT_MATCHMAKING_ELO,
            rightParticipantId: right.participantId,
            rightRating: ratingsByParticipantId.get(right.participantId) ?? DEFAULT_MATCHMAKING_ELO,
            winnerParticipantId
          })
        );
      } else {
        activeParticipants.forEach((participant) => {
          const currentRating = ratingsByParticipantId.get(participant.participantId) ?? DEFAULT_MATCHMAKING_ELO;
          ratingByParticipantUpdate[participant.participantId] = {
            afterRating: currentRating,
            beforeRating: currentRating,
            delta: 0
          };
        });
      }

      let updatedParticipantCount = 0;
      activeParticipants.forEach((participant) => {
        const outcome = buildOutcome({
          participantId: participant.participantId,
          winnerParticipantId
        });
        const fallbackLabel = 'Unknown Opponent';
        const opponentLabel = buildOpponentLabel({
          displayLabelByParticipant,
          fallbackLabel,
          participants: activeParticipants,
          selfParticipantId: participant.participantId
        });
        const ratingUpdate = ratingByParticipantUpdate[participant.participantId] ?? {
          afterRating: ratingsByParticipantId.get(participant.participantId) ?? DEFAULT_MATCHMAKING_ELO,
          beforeRating: ratingsByParticipantId.get(participant.participantId) ?? DEFAULT_MATCHMAKING_ELO,
          delta: 0
        };
        const shouldApplyEloUpdate = isRankedMatch && Boolean(participant.accountId);
        const effectiveRating = shouldApplyEloUpdate
          ? ratingUpdate.afterRating
          : ratingUpdate.beforeRating;

        if (participant.accountId) {
          const profile = ensureRegisteredProfile(participant.accountId, playedAt);
          if (!profile) {
            return;
          }

          if (shouldApplyEloUpdate) {
            playerCompetitiveProfileModel.updateByAccountId({
              accountId: participant.accountId,
              eloRating: effectiveRating,
              matchHistoryEnabled: profile.matchHistoryEnabled
            });
          }

          if (profile.matchHistoryEnabled) {
            playerMatchHistoryModel.create({
              accountId: participant.accountId,
              gameId: `${match.matchId}:${participant.participantId}:${randomUUID()}`,
              opponentLabel,
              outcome,
              playedAt
            });
          }

          updatedParticipantCount += 1;
          return;
        }

        if (participant.guestSessionId) {
          appendGuestMatchResult({
            afterRating: effectiveRating,
            guestSessionId: participant.guestSessionId,
            matchId: match.matchId,
            opponentLabel,
            outcome,
            playedAt
          });
          updatedParticipantCount += 1;
        }
      });

      return {
        updatedParticipantCount
      };
    }
  };
}
