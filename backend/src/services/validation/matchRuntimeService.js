/* Purpose: Provide an in-memory authoritative match runtime for UC-35 validation flows. */
import { ApiError } from '../../api/error-handler.js';

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function cloneMatch(match) {
  if (!match) {
    return null;
  }

  return structuredClone(match);
}

function createChainStateHash(chainPlayerIds) {
  return chainPlayerIds.join('::');
}

function createSnapshot(match, capturedAt) {
  return {
    capturedAt,
    chainStateHash: createChainStateHash(match.chainPlayerIds),
    currentPlayerId: match.currentPlayerId,
    matchId: match.matchId,
    snapshotId: `${match.matchId}::${capturedAt}`,
    turnId: match.turnId
  };
}

function buildNotFoundError(matchId) {
  return new ApiError({
    errorCode: 'match_not_found',
    message: `No active match exists for ${matchId}.`,
    status: 404
  });
}

function canTransitionSubmissionOutcome(previousOutcome, nextOutcome) {
  if (!previousOutcome || previousOutcome === nextOutcome) {
    return true;
  }

  if (previousOutcome === 'blocked_ambiguous_identity') {
    return [
      'accepted',
      'canceled',
      'rejected',
      'rejected_no_evidence',
      'validation_unavailable'
    ].includes(nextOutcome);
  }

  return false;
}

function toEliminatedSet(match) {
  return new Set(match.eliminatedParticipantIds);
}

function toAdvanceParticipants(match) {
  const eliminated = toEliminatedSet(match);

  return match.participants.map((participant) => {
    const isActiveRole = participant.role !== 'spectator';
    const isEliminated = eliminated.has(participant.participantId);

    return {
      ...participant,
      isConnected: participant.isConnected !== false && isActiveRole && !isEliminated
    };
  });
}

function listRemainingActiveParticipantIds(match) {
  const eliminated = toEliminatedSet(match);

  return match.participants
    .filter((participant) => participant.role !== 'spectator')
    .map((participant) => participant.participantId)
    .filter((participantId) => !eliminated.has(participantId));
}

/**
 * Create the authoritative match runtime service.
 * @param {{
 *   clock: { now: () => Date },
 *   turnAdvanceService?: { determineAdvance: (options: { currentParticipantId: string, participants: Array<Record<string, unknown>> }) => { nextParticipantId: string | null, paused: boolean, skippedParticipantIds: string[] } }
 * }} options
 */
export function createMatchRuntimeService({
  clock,
  turnAdvanceService = {
    determineAdvance({ currentParticipantId, participants }) {
      const currentIndex = participants.findIndex(
        (participant) => participant.participantId === currentParticipantId
      );
      const startIndex = currentIndex === -1 ? 0 : currentIndex;

      for (let offset = 1; offset <= participants.length; offset += 1) {
        const index = (startIndex + offset) % participants.length;
        const participant = participants[index];
        if (participant.isConnected !== false && participant.role !== 'spectator') {
          return {
            nextParticipantId: participant.participantId,
            paused: false,
            skippedParticipantIds: []
          };
        }
      }

      return {
        nextParticipantId: null,
        paused: true,
        skippedParticipantIds: []
      };
    }
  }
}) {
  const matches = new Map();

  function assertMatch(matchId) {
    const match = matches.get(matchId);
    if (!match) {
      throw buildNotFoundError(matchId);
    }

    return match;
  }

  function assertParticipant(match, participantId) {
    const participant = match.participants.find(
      (candidate) => candidate.participantId === participantId
    );

    if (!participant) {
      throw new ApiError({
        errorCode: 'match_submission_forbidden',
        message: 'The player is not an active participant in this match.',
        status: 403
      });
    }

    return participant;
  }

  return {
    assertSubmissionContext({ matchId, participantId, turnId }) {
      const match = assertMatch(matchId);
      const participant = assertParticipant(match, participantId);
      const eliminatedParticipantIds = toEliminatedSet(match);

      if (match.status !== 'active') {
        throw new ApiError({
          errorCode: 'match_not_active',
          message: 'Connection submissions are only allowed in active matches.',
          status: 409
        });
      }

      if (participant.role === 'spectator') {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Spectators cannot submit gameplay actions.',
          status: 403
        });
      }

      if (eliminatedParticipantIds.has(participantId)) {
        throw new ApiError({
          errorCode: 'participant_eliminated',
          message: 'This participant was eliminated and can no longer submit gameplay actions.',
          status: 409
        });
      }

      if (match.activeTurnParticipantId !== participantId) {
        throw new ApiError({
          errorCode: 'turn_not_owned_by_participant',
          message: 'Only the participant with the active turn may submit a connection.',
          status: 409
        });
      }

      if (match.turnId !== turnId) {
        throw new ApiError({
          details: {
            expectedTurnId: match.turnId
          },
          errorCode: 'stale_match_turn',
          message: 'The submission turn is no longer current for this match.',
          status: 409
        });
      }

      return cloneMatch(match);
    },
    authorizeParticipantActor({ actor, matchId, participantId }) {
      const match = assertMatch(matchId);
      const participant = assertParticipant(match, participantId);

      if (actor.role === 'registered_user' && participant.accountId === actor.accountId) {
        return { actor: { ...actor }, participant: { ...participant } };
      }

      if (actor.role === 'guest_user' && participant.guestSessionId === actor.guestSessionId) {
        return { actor: { ...actor }, participant: { ...participant } };
      }

      throw new ApiError({
        errorCode: 'match_submission_forbidden',
        message: 'The supplied session does not match the active participant.',
        status: 403
      });
    },
    findLatestMatchForActor(actor) {
      const matchesForActor = [...matches.values()]
        .map((match) => {
          const participant = match.participants.find((candidate) => {
            if (actor.role === 'registered_user') {
              return candidate.accountId === actor.accountId;
            }

            if (actor.role === 'guest_user') {
              return candidate.guestSessionId === actor.guestSessionId;
            }

            return false;
          });

          return participant ? { match, participant } : null;
        })
        .filter((entry) => entry !== null);

      if (matchesForActor.length === 0) {
        return null;
      }

      matchesForActor.sort((left, right) => {
        const leftPriority = left.match.status === 'active' ? 1 : 0;
        const rightPriority = right.match.status === 'active' ? 1 : 0;
        if (leftPriority !== rightPriority) {
          return rightPriority - leftPriority;
        }

        return Date.parse(right.match.createdAt) - Date.parse(left.match.createdAt);
      });

      return {
        match: cloneMatch(matchesForActor[0].match),
        participant: structuredClone(matchesForActor[0].participant)
      };
    },
    createMatch(matchInput) {
      assertNonEmptyString(matchInput.matchId, 'matchId');
      if (typeof matchInput.currentPlayerId !== 'string') {
        throw new TypeError('currentPlayerId must be a string.');
      }
      assertNonEmptyString(matchInput.turnId, 'turnId');

      if (!Array.isArray(matchInput.participants) || matchInput.participants.length === 0) {
        throw new TypeError('participants must contain at least one active participant.');
      }

      const participants = matchInput.participants.map((participant) => {
        assertNonEmptyString(participant.participantId, 'participantId');

        return {
          accountId: participant.accountId ?? null,
          displayName: participant.displayName ?? null,
          guestSessionId: participant.guestSessionId ?? null,
          isConnected: participant.isConnected !== false,
          participantId: participant.participantId,
          playerLabel: participant.playerLabel ?? null,
          selectedPowerupIds: Array.isArray(participant.selectedPowerupIds)
            ? participant.selectedPowerupIds
                .filter((value) => typeof value === 'string' && value.trim().length > 0)
                .map((value) => value.trim())
            : [],
          role: participant.role
        };
      });
      const inferredEliminatedParticipantIds = participants
        .filter((participant, index) => {
          const inputParticipant = matchInput.participants[index];
          return (
            typeof inputParticipant?.eliminatedAt === 'string' &&
            inputParticipant.eliminatedAt.trim().length > 0
          );
        })
        .map((participant) => participant.participantId);

      const activeTurnParticipantId =
        matchInput.activeTurnParticipantId ?? participants[0].participantId;
      const turnTimerSeconds =
        Number.isInteger(matchInput.turnTimerSeconds) && matchInput.turnTimerSeconds > 0
          ? matchInput.turnTimerSeconds
          : 30;
      const match = {
        activeTurnParticipantId,
        blockedPlayerPolicies: [...(matchInput.blockedPlayerPolicies ?? [])],
        chainPlayerIds: [...(matchInput.chainPlayerIds ?? [matchInput.currentPlayerId])],
        createdAt:
          typeof matchInput.createdAt === 'string' && matchInput.createdAt.trim().length > 0
            ? matchInput.createdAt
            : clock.now().toISOString(),
        currentPlayerId: matchInput.currentPlayerId,
        guestParticipationAllowed: matchInput.guestParticipationAllowed !== false,
        eliminatedParticipantIds: [
          ...new Set([...(matchInput.eliminatedParticipantIds ?? []), ...inferredEliminatedParticipantIds])
        ],
        maxSpectators: matchInput.maxSpectators ?? 10,
        matchId: matchInput.matchId,
        matchMode: matchInput.matchMode ?? 'ranked',
        phase: matchInput.phase ?? (matchInput.status === 'active' ? 'in_match' : 'pre_match'),
        participants,
        privacyRestricted: Boolean(matchInput.privacyRestricted),
        spectatorChainVisibility: matchInput.spectatorChainVisibility ?? 'available',
        spectatorModeEnabled: matchInput.spectatorModeEnabled !== false,
        settingsSnapshot:
          matchInput.settingsSnapshot && typeof matchInput.settingsSnapshot === 'object'
            ? structuredClone(matchInput.settingsSnapshot)
            : null,
        status: matchInput.status ?? 'active',
        submissions: {},
        turnTimerSeconds,
        turnId: matchInput.turnId,
        turnSequence: matchInput.turnSequence ?? 1
      };

      matches.set(match.matchId, match);
      return cloneMatch(match);
    },
    finalizeSubmission({
      eventPayload,
      matchId,
      outcome,
      response,
      snapshotAfter = null,
      submissionId
    }) {
      const match = assertMatch(matchId);
      const submission = match.submissions[submissionId];

      if (!submission) {
        throw new ApiError({
          errorCode: 'submission_not_found',
          message: `No submission exists for ${submissionId}.`,
          status: 404
        });
      }

      if (!canTransitionSubmissionOutcome(submission.outcome, outcome)) {
        throw new ApiError({
          errorCode: 'submission_outcome_conflict',
          message: 'A submission cannot be finalized with contradictory validation outcomes.',
          status: 409
        });
      }

      match.submissions[submissionId] = {
        ...submission,
        eventPayload: eventPayload ? structuredClone(eventPayload) : null,
        outcome,
        response: response ? structuredClone(response) : null,
        snapshotAfter
      };

      return structuredClone(match.submissions[submissionId]);
    },
    getMatch(matchId) {
      return cloneMatch(matches.get(matchId) ?? null);
    },
    getSubmission(matchId, submissionId) {
      const match = matches.get(matchId);
      if (!match) {
        return null;
      }

      const submission = match.submissions[submissionId];
      return submission ? structuredClone(submission) : null;
    },
    listMatches() {
      return [...matches.values()].map(cloneMatch);
    },
    listSubmissions(matchId) {
      const match = matches.get(matchId);
      if (!match) {
        return [];
      }

      return Object.values(match.submissions).map((submission) => structuredClone(submission));
    },
    setMatchStatus(matchId, status) {
      const match = assertMatch(matchId);
      match.status = status;
      return cloneMatch(match);
    },
    setBlockedPlayerPolicies(matchId, blockedPlayerPolicies) {
      const match = assertMatch(matchId);
      match.blockedPlayerPolicies = [...(blockedPlayerPolicies ?? [])];
      return cloneMatch(match);
    },
    setSpectatorChainVisibility(matchId, spectatorChainVisibility) {
      const match = assertMatch(matchId);
      match.spectatorChainVisibility = spectatorChainVisibility;
      return cloneMatch(match);
    },
    setParticipantConnection({ isConnected, matchId, participantId }) {
      const match = assertMatch(matchId);
      const participant = assertParticipant(match, participantId);
      participant.isConnected = Boolean(isConnected);
      return cloneMatch(match);
    },
    registerSubmission({
      matchId,
      participantId,
      receivedAt = clock.now().toISOString(),
      submissionId,
      submittedPlayerText,
      turnId
    }) {
      const match = assertMatch(matchId);
      const existingSubmission = match.submissions[submissionId];

      if (existingSubmission) {
        if (existingSubmission.participantId !== participantId) {
          throw new ApiError({
            errorCode: 'match_submission_forbidden',
            message: 'Submission identifiers are scoped to the original participant.',
            status: 403
          });
        }

        if (!existingSubmission.outcome) {
          throw new ApiError({
            errorCode: 'submission_already_pending',
            message: 'The submission is already pending validation.',
            status: 409
          });
        }

        return structuredClone(existingSubmission);
      }

      match.submissions[submissionId] = {
        currentPlayerId: match.currentPlayerId,
        matchId,
        outcome: null,
        participantId,
        receivedAt,
        response: null,
        snapshotBefore: createSnapshot(match, receivedAt),
        submissionId,
        submittedPlayerText,
        turnId,
        validationStatus: 'pending'
      };

      return structuredClone(match.submissions[submissionId]);
    },
    resolveEvidenceViewer({ actor, matchId, participantId, submissionId }) {
      const match = assertMatch(matchId);
      const submission = match.submissions[submissionId];

      if (!submission) {
        throw new ApiError({
          errorCode: 'submission_not_found',
          message: `No submission exists for ${submissionId}.`,
          status: 404
        });
      }

      if (actor.role === 'admin') {
        return {
          actor: { ...actor },
          submission: structuredClone(submission)
        };
      }

      this.authorizeParticipantActor({
        actor,
        matchId,
        participantId
      });

      if (submission.participantId !== participantId) {
        throw new ApiError({
          errorCode: 'validation_evidence_forbidden',
          message: 'Only the submitting participant may review this evidence reference.',
          status: 403
        });
      }

      return {
        actor: { ...actor },
        submission: structuredClone(submission)
      };
    },
    applyTimeoutLoss({ matchId, participantId, turnId }) {
      const match = assertMatch(matchId);
      const participant = assertParticipant(match, participantId);
      const eliminatedParticipantIds = toEliminatedSet(match);

      if (participant.role === 'spectator') {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Spectators cannot be resolved as timeout losers.',
          status: 409
        });
      }

      if (match.turnId !== turnId) {
        throw new ApiError({
          details: {
            expectedTurnId: match.turnId
          },
          errorCode: 'stale_match_turn',
          message: 'Timeout resolution turn is no longer current for this match.',
          status: 409
        });
      }

      if (match.activeTurnParticipantId !== participantId) {
        throw new ApiError({
          errorCode: 'turn_not_owned_by_participant',
          message: 'Timeout resolution can only target the active participant.',
          status: 409
        });
      }

      if (eliminatedParticipantIds.has(participantId)) {
        throw new ApiError({
          errorCode: 'participant_eliminated',
          message: 'This participant was already eliminated.',
          status: 409
        });
      }

      eliminatedParticipantIds.add(participantId);
      match.eliminatedParticipantIds = [...eliminatedParticipantIds];
      const remainingParticipants = listRemainingActiveParticipantIds(match);

      if (remainingParticipants.length <= 1) {
        match.status = 'completed';
        match.winnerParticipantId = remainingParticipants[0] ?? null;
        match.completedReason = 'timeout';
        match.lastTurnAdvance = {
          nextParticipantId: null,
          paused: false,
          skippedParticipantIds: []
        };

        return {
          match: cloneMatch(match),
          outcome: 'match_ended',
          paused: false,
          skippedParticipantIds: [],
          winnerParticipantId: match.winnerParticipantId
        };
      }

      const advanceDecision = turnAdvanceService.determineAdvance({
        currentParticipantId: participantId,
        participants: toAdvanceParticipants(match)
      });
      match.turnSequence += 1;
      match.turnId = `turn-${match.turnSequence}`;
      match.activeTurnParticipantId = advanceDecision.nextParticipantId ?? match.activeTurnParticipantId;
      match.status = advanceDecision.paused ? 'paused' : 'active';
      match.lastTurnAdvance = {
        nextParticipantId: advanceDecision.nextParticipantId,
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds]
      };

      return {
        match: cloneMatch(match),
        outcome: 'eliminated',
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds],
        winnerParticipantId: null
      };
    },
    advanceTurnWithoutSubmission({ matchId, participantId }) {
      const match = assertMatch(matchId);
      const participant = assertParticipant(match, participantId);
      const eliminatedParticipantIds = toEliminatedSet(match);

      if (match.status !== 'active') {
        throw new ApiError({
          errorCode: 'match_not_active',
          message: 'Turn advancement is only allowed in active matches.',
          status: 409
        });
      }

      if (participant.role === 'spectator') {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Spectators cannot advance turn ownership.',
          status: 403
        });
      }

      if (eliminatedParticipantIds.has(participantId)) {
        throw new ApiError({
          errorCode: 'participant_eliminated',
          message: 'This participant was eliminated and can no longer advance turns.',
          status: 409
        });
      }

      if (match.activeTurnParticipantId !== participantId) {
        throw new ApiError({
          errorCode: 'turn_not_owned_by_participant',
          message: 'Only the participant with the active turn may advance turn ownership.',
          status: 409
        });
      }

      const advanceDecision = turnAdvanceService.determineAdvance({
        currentParticipantId: match.activeTurnParticipantId,
        participants: toAdvanceParticipants(match)
      });

      match.turnSequence += 1;
      match.turnId = `turn-${match.turnSequence}`;
      match.status = advanceDecision.paused ? 'paused' : 'active';
      match.activeTurnParticipantId =
        advanceDecision.nextParticipantId ?? match.activeTurnParticipantId;
      match.lastTurnAdvance = {
        nextParticipantId: advanceDecision.nextParticipantId,
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds]
      };

      return {
        ...createSnapshot(match, clock.now().toISOString()),
        nextParticipantId: advanceDecision.nextParticipantId,
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds]
      };
    },
    updateAcceptedMatchState({ acceptedPlayerId, evaluatedAt, matchId }) {
      const match = assertMatch(matchId);
      const advanceDecision = turnAdvanceService.determineAdvance({
        currentParticipantId: match.activeTurnParticipantId,
        participants: toAdvanceParticipants(match)
      });
      match.chainPlayerIds = [...match.chainPlayerIds, acceptedPlayerId];
      match.currentPlayerId = acceptedPlayerId;
      match.turnSequence += 1;
      match.turnId = `turn-${match.turnSequence}`;
      match.status = advanceDecision.paused ? 'paused' : 'active';
      match.activeTurnParticipantId =
        advanceDecision.nextParticipantId ?? match.activeTurnParticipantId;
      match.lastTurnAdvance = {
        nextParticipantId: advanceDecision.nextParticipantId,
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds]
      };

      return {
        ...createSnapshot(match, evaluatedAt),
        nextParticipantId: advanceDecision.nextParticipantId,
        paused: advanceDecision.paused,
        skippedParticipantIds: [...advanceDecision.skippedParticipantIds]
      };
    }
  };
}
