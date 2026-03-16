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

/**
 * Create the authoritative match runtime service.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createMatchRuntimeService({ clock }) {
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

  function rotateParticipant(match) {
    const currentIndex = match.participants.findIndex(
      (participant) => participant.participantId === match.activeTurnParticipantId
    );

    if (currentIndex === -1) {
      return match.participants[0].participantId;
    }

    const nextIndex = (currentIndex + 1) % match.participants.length;
    return match.participants[nextIndex].participantId;
  }

  return {
    assertSubmissionContext({ matchId, participantId, turnId }) {
      const match = assertMatch(matchId);
      assertParticipant(match, participantId);

      if (match.status !== 'active') {
        throw new ApiError({
          errorCode: 'match_not_active',
          message: 'Connection submissions are only allowed in active matches.',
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
    createMatch(matchInput) {
      assertNonEmptyString(matchInput.matchId, 'matchId');
      assertNonEmptyString(matchInput.currentPlayerId, 'currentPlayerId');
      assertNonEmptyString(matchInput.turnId, 'turnId');

      if (!Array.isArray(matchInput.participants) || matchInput.participants.length === 0) {
        throw new TypeError('participants must contain at least one active participant.');
      }

      const participants = matchInput.participants.map((participant) => {
        assertNonEmptyString(participant.participantId, 'participantId');

        return {
          accountId: participant.accountId ?? null,
          guestSessionId: participant.guestSessionId ?? null,
          participantId: participant.participantId,
          role: participant.role
        };
      });

      const activeTurnParticipantId =
        matchInput.activeTurnParticipantId ?? participants[0].participantId;
      const match = {
        activeTurnParticipantId,
        chainPlayerIds: [...(matchInput.chainPlayerIds ?? [matchInput.currentPlayerId])],
        currentPlayerId: matchInput.currentPlayerId,
        matchId: matchInput.matchId,
        participants,
        status: matchInput.status ?? 'active',
        submissions: {},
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

      if (submission.outcome && submission.outcome !== outcome) {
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
    updateAcceptedMatchState({ acceptedPlayerId, evaluatedAt, matchId }) {
      const match = assertMatch(matchId);
      match.chainPlayerIds = [...match.chainPlayerIds, acceptedPlayerId];
      match.currentPlayerId = acceptedPlayerId;
      match.turnSequence += 1;
      match.turnId = `turn-${match.turnSequence}`;
      match.activeTurnParticipantId = rotateParticipant(match);

      return createSnapshot(match, evaluatedAt);
    }
  };
}
