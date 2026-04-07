/* Purpose: Orchestrate authoritative UC-35/UC-06 identity resolution, validation, and turn-state outcomes. */
import { ApiError } from "../../api/error-handler.js";
import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE,
  createRateLimitedTurnResponse,
  createRejectedTurnResponse,
  createTurnValidationError,
  createUnavailableTurnResponse,
} from "../../api/errors/turnSubmissionErrors.js";
import { selectGuidance } from "../../validation/uc44/guidance-policy.js";
import { normalizePlayerSubmissionText } from "../../validation/uc44/normalization.js";
import { aggregateValidationErrors } from "../../validation/uc44/reason-aggregation.js";

const CONNECTION_USAGE_LIMIT = 3;

function normalizeOptionalString(value) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function buildAcceptedEvent({
  canonicalPlayerId,
  connectionExplanation,
  connectionMetadata,
  participantId,
  responseBody,
  submissionId,
  turnAdvanced,
}) {
  return {
    canonicalPlayerId,
    connectionExplanation,
    connectionMetadata,
    evidenceSummary: { ...responseBody.evidenceSummary },
    nextParticipantId: responseBody.nextParticipantId ?? null,
    participantId,
    stateChanged: true,
    submissionId,
    turnAdvanced,
    validationStatus: "accepted",
  };
}

function buildRejectedEvent({
  canonicalPlayerId,
  participantId,
  responseBody,
  submissionId,
  validationStatus,
}) {
  return {
    canonicalPlayerId,
    dismissalTimerRestarted: responseBody.dismissalTimerRestarted ?? false,
    errors: responseBody.errors,
    messageAutoDismissSeconds: responseBody.messageAutoDismissSeconds ?? null,
    messageGroupId: responseBody.messageGroupId ?? null,
    participantId,
    replacedPriorMessageGroup: responseBody.replacedPriorMessageGroup ?? false,
    replacedPriorMessageGroupId:
      responseBody.replacedPriorMessageGroupId ?? null,
    stateChanged: false,
    submissionId,
    timerBehavior: responseBody.timerBehavior ?? "running_unchanged",
    turnAdvanced: false,
    validationStatus,
  };
}

function buildAmbiguousEvent({ disambiguation, participantId, submissionId }) {
  return {
    disambiguation,
    participantId,
    stateChanged: false,
    submissionId,
    turnAdvanced: false,
    validationStatus: "ambiguous",
  };
}

function buildUnavailableEvent({ participantId, responseBody, submissionId }) {
  return {
    dismissalTimerRestarted: responseBody.dismissalTimerRestarted ?? false,
    messageAutoDismissSeconds: responseBody.messageAutoDismissSeconds ?? null,
    messageGroupId: responseBody.messageGroupId ?? null,
    participantId,
    replacedPriorMessageGroup: responseBody.replacedPriorMessageGroup ?? false,
    replacedPriorMessageGroupId:
      responseBody.replacedPriorMessageGroupId ?? null,
    retryContext: responseBody.retryContext,
    stateChanged: false,
    submissionId,
    timerBehavior: responseBody.timerBehavior ?? "running_unchanged",
    turnAdvanced: false,
    validationStatus: "validation_unavailable",
  };
}

function buildRateLimitedEvent({ participantId, rateLimit, submissionId }) {
  return {
    participantId,
    rateLimit,
    retryAfterSeconds: rateLimit.retryAfterSeconds,
    stateChanged: false,
    submissionId,
    turnAdvanced: false,
    validationStatus: "rate_limited",
  };
}

/**
 * Create the UC-35/UC-06 connection-validation orchestration service.
 * @param {{
 *   chainService?: { createEntry: (options: Record<string, unknown>) => { entryId: string } },
 *   chainRealtimeService?: {
 *     publishChainUpdated: (options: { matchId: string }) => unknown
 *   },
 *   clock: { now: () => Date },
 *   connectionExplanationChannel?: { publishAcceptedConnectionExplanation: ({ matchId: string, payload: Record<string, unknown> }) => unknown },
 *   connectionExplanationService?: { recordAcceptedConnectionExplanation: (options: Record<string, unknown>) => Record<string, unknown> | null },
 *   connectionMetadataChannel?: { publishAcceptedConnectionMetadata: ({ matchId: string, payload: Record<string, unknown> }) => unknown },
 *   connectionMetadataService?: { recordAcceptedConnectionMetadata: (options: Record<string, unknown>) => Record<string, unknown> | null },
 *   connectionValidationPublisher: ReturnType<import('../../realtime/connectionValidationPublisher.js').createConnectionValidationPublisher>,
 *   matchRuntimeService: ReturnType<import('./matchRuntimeService.js').createMatchRuntimeService>,
 *   nhlEvidenceLookupService: ReturnType<import('./nhlEvidenceLookupService.js').createNhlEvidenceLookupService>,
 *   playerIdentityResolutionService: ReturnType<import('./playerIdentityResolutionService.js').createPlayerIdentityResolutionService> & {
 *     resolveSelectedCanonicalPlayer?: (options: {
 *       currentPlayerId: string,
 *       occurredAt: string,
 *       submittedCanonicalPlayerId: string,
 *       submittedPlayerText: string
 *     }) => { canonicalPlayerId: string, resolutionStatus: 'not_found' | 'resolved' | 'text_mismatch' }
 *   },
 *   spectatorChainUpdatePublisher?: { publishAcceptedUpdate: (options: { matchId: string }) => unknown },
 *   teammateValidationService?: { findTeammateEvidence: (options: { currentPlayerId: string, submittedCanonicalPlayerId: string }) => { qualifyingCandidates: Array<Record<string, unknown>> } },
 *   submissionRateLimitService?: {
 *     evaluateSubmission: (options: { matchId: string, playerId: string, serverTimestamp: string, turnId: string }) => {
 *       allowed: boolean,
 *       cooldownUntil: string | null,
 *       state: { submissionCount: number } | null
 *     }
 *   },
 *   turnAvailabilityService?: {
 *     buildRetryContext: () => Record<string, unknown>,
 *     clearUnavailable: (matchId: string, occurredAt: string) => void,
 *     markUnavailable: (matchId: string, occurredAt: string) => void,
 *     shouldBlock: (matchId: string) => boolean
 *   },
 *   turnDuplicateService?: { findDuplicate: (options: { canonicalPlayerId: string, chainPlayerIds: string[] }) => null | { priorChainEntryId: string, priorOrderIndex: number } },
 *   turnInputService?: {
 *     createAmbiguousDisambiguationPayload: (options: Record<string, unknown>) => { candidates: Array<Record<string, unknown>>, expiresAt: string },
 *     resolveCandidateFromDisambiguation: (options: { candidateId: string, disambiguation: Record<string, unknown> }) => Record<string, unknown> | null,
 *     validateSubmittedPlayerText: (submittedPlayerText: string) => { error: Record<string, unknown> | null, isValid: boolean, normalizedText: string }
 *   },
 *   turnChannel?: {
 *     publishTurnAdvance: ({ matchId: string, payload: Record<string, unknown> }) => unknown,
 *     publishTurnState: ({ matchId: string, payload: Record<string, unknown> }) => unknown,
 *     publishValidationResult: ({ matchId: string, payload: Record<string, unknown> }) => unknown
 *   },
 *   timeoutRealtimeService?: ReturnType<import('../timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService?: ReturnType<import('../timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   timerService?: ReturnType<import('../timer/timerService.js').createTimerService>,
 *   observabilityLogger?: { record: (event: Record<string, unknown>) => void },
 *   validationEvidenceService: ReturnType<import('./validationEvidenceService.js').createValidationEvidenceService>,
 *   validationLatencyMetricsService: ReturnType<import('./validationLatencyMetricsService.js').createValidationLatencyMetricsService>
 * }} options
 */
export function createConnectionValidationService({
  chainService = {
    createEntry() {
      return {
        entryId: null,
      };
    },
  },
  chainRealtimeService = {
    publishChainUpdated() {
      return null;
    },
  },
  clock,
  connectionExplanationChannel = {
    publishAcceptedConnectionExplanation() {
      return null;
    },
  },
  connectionExplanationService = {
    recordAcceptedConnectionExplanation() {
      return null;
    },
  },
  connectionMetadataChannel = {
    publishAcceptedConnectionMetadata() {
      return null;
    },
  },
  connectionMetadataService = {
    recordAcceptedConnectionMetadata() {
      return null;
    },
  },
  connectionValidationPublisher,
  matchRuntimeService,
  nhlEvidenceLookupService,
  playerIdentityResolutionService,
  spectatorChainUpdatePublisher = {
    publishAcceptedUpdate() {
      return null;
    },
  },
  submissionRateLimitService = {
    evaluateSubmission() {
      return {
        allowed: true,
        cooldownUntil: null,
        state: null,
      };
    },
  },
  teammateValidationService = {
    findTeammateEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
      return nhlEvidenceLookupService.lookupEvidence({
        currentPlayerId,
        submittedCanonicalPlayerId,
      });
    },
  },
  turnAvailabilityService = {
    buildRetryContext() {
      return {
        reasonCode: TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE,
        retryMode: "auto_retry_then_manual",
        stateExpectation: "match_progress_unchanged",
      };
    },
    clearUnavailable() {},
    markUnavailable() {},
    shouldBlock() {
      return false;
    },
  },
  turnDuplicateService = {
    findDuplicate() {
      return null;
    },
  },
  turnInputService = {
    createAmbiguousDisambiguationPayload({ candidates, resolvedAt }) {
      return {
        candidates: candidates ?? [],
        expiresAt: new Date(Date.parse(resolvedAt) + 60_000).toISOString(),
      };
    },
    resolveCandidateFromDisambiguation({ candidateId, disambiguation }) {
      return (
        (disambiguation?.candidates ?? []).find(
          (candidate) => candidate.candidateId === candidateId,
        ) ?? null
      );
    },
    validateSubmittedPlayerText(submittedPlayerText) {
      return {
        error: null,
        isValid: true,
        normalizedText: submittedPlayerText,
      };
    },
  },
  turnChannel = {
    publishTurnAdvance() {},
    publishTurnPause() {},
    publishTurnState() {},
    publishValidationResult() {},
  },
  timeoutRealtimeService = {
    publishResolved() {
      return null;
    },
  },
  observabilityLogger = {
    record() {
      return null;
    },
  },
  playerSubmissionValidationService,
  timeoutResolutionService = {
    resolveTimeout() {
      return null;
    },
  },
  timerService = {
    ensureTimer({ matchId, turnId }) {
      const serverTimestamp = clock.now().toISOString();
      return {
        expiresAt: serverTimestamp,
        matchId,
        remainingMs: 0,
        serverTimestamp,
        turnId,
      };
    },
    isSubmissionBeforeExpiry() {
      return true;
    },
  },
  validationEvidenceService,
  validationLatencyMetricsService,
}) {
  const uc44ValidationService = playerSubmissionValidationService ?? {
    buildRejectedResponse({
      errors,
      status = 409,
      submissionId,
      validationStatus = "rejected",
    }) {
      const response = createRejectedTurnResponse({
        errors,
        status,
        submissionId,
        validationStatus,
      });
      response.body.message = errors[0]?.message ?? null;
      response.body.reasonCode = errors[0]?.reasonCode ?? null;
      return response;
    },
    buildUnavailableResponse({ submissionId }) {
      const response = createUnavailableTurnResponse({
        retryContext: turnAvailabilityService.buildRetryContext(),
        submissionId,
      });
      response.body.message =
        "NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.";
      response.body.reasonCode =
        TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE;
      return response;
    },
    clearParticipantContext() {
      return null;
    },
  };

  function resolveCurrentPlayerName(match) {
    return (
      playerIdentityResolutionService.getCanonicalPlayerDisplayName?.(
        match.currentPlayerId,
      ) ?? match.currentPlayerId
    );
  }

  function normalizeConnectionUsagePart(value) {
    return typeof value === "string" && value.trim().length > 0
      ? value.trim()
      : null;
  }

  function resolveTeamDisplayName(teamId) {
    return normalizeConnectionUsagePart(
      validationEvidenceService.getTeamDisplayName?.(teamId),
    );
  }

  function createConnectionUsageKey({ seasonLabel, teamId }) {
    const normalizedTeamId = normalizeConnectionUsagePart(teamId);
    const normalizedSeasonLabel = normalizeConnectionUsagePart(seasonLabel);

    if (!normalizedTeamId || !normalizedSeasonLabel) {
      return null;
    }

    return `${normalizedTeamId.toLowerCase()}::${normalizedSeasonLabel.toLowerCase()}`;
  }

  function buildConnectionUsageContext({
    seasonLabel,
    teamDisplayName,
    teamId,
  }) {
    const key = createConnectionUsageKey({
      seasonLabel,
      teamId,
    });
    if (!key) {
      return null;
    }

    return {
      key,
      seasonLabel: normalizeConnectionUsagePart(seasonLabel),
      teamDisplayName:
        normalizeConnectionUsagePart(teamDisplayName) ??
        resolveTeamDisplayName(teamId) ??
        normalizeConnectionUsagePart(teamId),
      teamId: normalizeConnectionUsagePart(teamId),
    };
  }

  function listQualifyingConnectionContexts(qualifyingCandidates) {
    const contexts = [];
    const seenKeys = new Set();

    /* c8 ignore next 1 */
    for (const candidate of qualifyingCandidates ?? []) {
      const context = buildConnectionUsageContext({
        seasonLabel: candidate?.supportingSeasonLabel,
        teamDisplayName: resolveTeamDisplayName(candidate?.supportingTeamId),
        teamId: candidate?.supportingTeamId,
      });

      if (!context || seenKeys.has(context.key)) {
        continue;
      }

      seenKeys.add(context.key);
      contexts.push(context);
    }

    return contexts;
  }

  function listAcceptedSubmissionConnectionContexts(submissionId) {
    const metadataRecord =
      connectionMetadataService?.getStoredRecord?.(submissionId);
    if (!metadataRecord) {
      return [];
    }

    const contexts = [];
    const seenKeys = new Set();
    const sourceRecords = [
      metadataRecord.snapshot,
      ...(Array.isArray(metadataRecord.alternateContexts)
        ? metadataRecord.alternateContexts
        : []),
    ];

    for (const record of sourceRecords) {
      const context = buildConnectionUsageContext({
        seasonLabel: record?.seasonLabel,
        teamDisplayName: record?.teamDisplayName,
        teamId: record?.teamId,
      });

      if (!context || seenKeys.has(context.key)) {
        continue;
      }

      seenKeys.add(context.key);
      contexts.push(context);
    }

    return contexts;
  }

  function buildAcceptedConnectionUsageCounts(match) {
    const counts = new Map();

    for (const submission of Object.values(match?.submissions ?? {})) {
      if (
        submission?.outcome !== "accepted" ||
        typeof submission?.submissionId !== "string"
      ) {
        continue;
      }

      for (const context of listAcceptedSubmissionConnectionContexts(
        submission.submissionId,
      )) {
        counts.set(context.key, (counts.get(context.key) ?? 0) + 1);
      }
    }

    return counts;
  }

  function formatConnectionUsageLabel(context) {
    /* c8 ignore next 1 */
    return `${context.teamDisplayName ?? context.teamId} ${context.seasonLabel}`.trim();
  }

  function createConnectionUsageLimitError(exhaustedConnections) {
    const exhaustedLabels = exhaustedConnections.map((context) =>
      formatConnectionUsageLabel(context),
    );
    const listFormatter = new Intl.ListFormat("en", {
      style: "long",
      type: "conjunction",
    });
    const exhaustedLabelText = listFormatter.format(exhaustedLabels);

    return createTurnValidationError({
      message:
        exhaustedConnections.length === 1
          ? `This player cannot be used because the ${exhaustedLabelText} connection has already been used ${CONNECTION_USAGE_LIMIT} times in this match.`
          : `This player cannot be used because these connections have already been used ${CONNECTION_USAGE_LIMIT} times in this match: ${exhaustedLabelText}.`,
      nextStep:
        "Choose a player connected through different team/year links. Each team/year connection can only be used 3 times per match.",
      nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
      reasonCategory: TURN_REASON_CATEGORY.RULE_VIOLATION,
      reasonCode: TURN_REASON_CODE.CONNECTION_USAGE_LIMIT_REACHED,
    });
  }

  function normalizeBlockingValue(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
  }

  function readBlockingDisplayValue(value) {
    if (typeof value !== "string") {
      return "";
    }

    return value.trim();
  }

  function matchesBlockedSeason(criterionValue, seasonLabel) {
    const normalizedCriterion = normalizeBlockingValue(criterionValue);
    const normalizedSeasonLabel = normalizeBlockingValue(seasonLabel);
    if (!normalizedCriterion || !normalizedSeasonLabel) {
      return false;
    }

    if (normalizedCriterion === normalizedSeasonLabel) {
      return true;
    }

    if (/^\d{4}$/.test(normalizedCriterion)) {
      return normalizedSeasonLabel.split("-").includes(normalizedCriterion);
    }

    return false;
  }

  function matchesCriterionPolicy({ policy, qualifyingCandidates }) {
    const blockedCriterionType = normalizeBlockingValue(
      policy.blockedCriterionType,
    );
    const blockedCriterionValue = normalizeBlockingValue(
      policy.blockedCriterionValue,
    );
    if (!blockedCriterionType || !blockedCriterionValue) {
      return false;
    }

    return qualifyingCandidates.some((candidate) => {
      if (blockedCriterionType === "team") {
        const teamDisplayName = normalizeBlockingValue(
          resolveTeamDisplayName(candidate.supportingTeamId),
        );
        const teamId = normalizeBlockingValue(candidate.supportingTeamId);
        return (
          (teamDisplayName &&
            teamDisplayName.includes(blockedCriterionValue)) ||
          (teamId && teamId === blockedCriterionValue)
        );
      }

      if (blockedCriterionType === "year") {
        return matchesBlockedSeason(
          blockedCriterionValue,
          candidate.supportingSeasonLabel,
        );
      }

      return false;
    });
  }

  function resolveBlockingPolicy(
    match,
    canonicalPlayerId,
    participantId,
    qualifyingCandidates,
    submittedPlayerName,
  ) {
    const matchingPolicy = (match.blockedPlayerPolicies ?? []).find(
      (candidate) => {
        const appliesToParticipant =
          !candidate.participantId || candidate.participantId === participantId;
        const appliesToTurn =
          !candidate.turnId || candidate.turnId === match.turnId;
        if (!appliesToParticipant || !appliesToTurn) {
          return false;
        }

        if (candidate.blockedCanonicalPlayerId === canonicalPlayerId) {
          return true;
        }

        return matchesCriterionPolicy({
          policy: candidate,
          qualifyingCandidates,
        });
      },
    );
    if (!matchingPolicy) {
      return null;
    }

    return {
      blockedPlayerName:
        matchingPolicy.blockedPlayerName ?? submittedPlayerName,
      blockedCriterionType: normalizeBlockingValue(
        matchingPolicy.blockedCriterionType,
      ),
      blockedCriterionValue: readBlockingDisplayValue(
        matchingPolicy.blockedCriterionValue,
      ),
      blockingOpponentDisplayName:
        matchingPolicy.blockingOpponentDisplayName ?? "the opponent",
    };
  }

  function publishTurnStateAndAdvance({ matchId, snapshotAfter }) {
    const latestMatch = matchRuntimeService.getMatch(matchId);
    if (!latestMatch) {
      return;
    }

    const activeParticipant = (latestMatch.participants ?? []).find(
      (participant) =>
        participant.participantId === latestMatch.activeTurnParticipantId,
    );
    const activePlayerName =
      normalizeOptionalString(activeParticipant?.displayName) ??
      normalizeOptionalString(activeParticipant?.playerLabel) ??
      "Unknown player";

    const fallbackRemainingMs =
      Number.isInteger(latestMatch.turnTimerSeconds) &&
      latestMatch.turnTimerSeconds > 0
        ? latestMatch.turnTimerSeconds * 1000
        : 30_000;
    const timerState = timerService.ensureTimer({
      matchId,
      turnId: latestMatch.turnId,
    });
    const remainingMs =
      Number.isInteger(timerState?.remainingMs) && timerState.remainingMs > 0
        ? timerState.remainingMs
        : fallbackRemainingMs;
    const serverTimestamp =
      timerState?.serverTimestamp ?? clock.now().toISOString();
    const timerRemainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

    turnChannel.publishTurnState({
      matchId,
      payload: {
        activePlayerId: latestMatch.currentPlayerId,
        activePlayerName,
        currentParticipantId: latestMatch.activeTurnParticipantId,
        matchId,
        mostRecentPlayer: latestMatch.currentPlayerId,
        remainingMs,
        serverTimestamp,
        timerRemainingSeconds,
        turnId: latestMatch.turnId,
      },
    });
    turnChannel.publishTurnAdvance({
      matchId,
      payload: {
        nextParticipantId: snapshotAfter.nextParticipantId ?? null,
        paused: snapshotAfter.paused,
        skippedParticipantIds: snapshotAfter.skippedParticipantIds,
      },
    });

    if (snapshotAfter.paused) {
      turnChannel.publishTurnPause({
        matchId,
        payload: {
          activePlayerId: latestMatch.currentPlayerId,
          matchId,
          serverTimestamp,
          statusMessage: "Waiting for the active player to reconnect.",
          turnId: latestMatch.turnId,
        },
      });
    }
  }

  function finalizeAndPublish({
    eventPayload,
    matchId,
    outcome,
    response,
    snapshotAfter = null,
    submissionId,
  }) {
    const finalizedSubmission = matchRuntimeService.finalizeSubmission({
      eventPayload,
      matchId,
      outcome,
      response,
      snapshotAfter,
      submissionId,
    });

    if (eventPayload) {
      connectionValidationPublisher.publishValidationResult({
        matchId,
        payload: eventPayload,
      });
      turnChannel.publishValidationResult({
        matchId,
        payload: eventPayload,
      });
    }

    if (snapshotAfter && outcome === "accepted") {
      publishTurnStateAndAdvance({
        matchId,
        snapshotAfter,
      });
    }

    return finalizedSubmission.response;
  }

  function rejectInvalid({
    canonicalPlayerId,
    errors,
    matchId,
    participantId,
    receivedAt,
    submissionId,
    validationStatus = "rejected",
  }) {
    const validatedAt = clock.now().toISOString();
    const response = uc44ValidationService.buildRejectedResponse({
      errors,
      matchId,
      participantId,
      serverTimestamp: validatedAt,
      submissionId,
      validationStatus,
    });

    validationLatencyMetricsService.recordOutcome({
      outcome:
        validationStatus === "rejected_no_evidence"
          ? validationStatus
          : "rejected",
      receivedAt,
      submissionId,
      validatedAt,
    });

    return finalizeAndPublish({
      eventPayload: buildRejectedEvent({
        canonicalPlayerId,
        participantId,
        responseBody: response.body,
        submissionId,
        validationStatus: response.body.validationStatus,
      }),
      matchId,
      outcome: validationStatus,
      response,
      submissionId,
    });
  }

  function rejectUnavailable({ matchId, participantId, submissionId }) {
    const occurredAt = clock.now().toISOString();
    turnAvailabilityService.markUnavailable(matchId, occurredAt);

    const response = uc44ValidationService.buildUnavailableResponse({
      matchId,
      participantId,
      serverTimestamp: occurredAt,
      submissionId,
    });
    const eventPayload = buildUnavailableEvent({
      participantId,
      responseBody: response.body,
      submissionId,
    });

    return finalizeAndPublish({
      eventPayload,
      matchId,
      outcome: "validation_unavailable",
      response,
      submissionId,
    });
  }

  function rejectRateLimited({
    matchId,
    participantId,
    rateLimitDecision,
    submissionId,
  }) {
    const retryAfterSeconds = Math.max(
      0,
      Math.ceil(
        (Date.parse(
          rateLimitDecision.cooldownUntil ?? clock.now().toISOString(),
        ) -
          clock.now().getTime()) /
          1000,
      ),
    );
    const rateLimit = {
      cooldownSeconds: 15,
      currentCount: rateLimitDecision.state?.submissionCount ?? 0,
      limit: 5,
      retryAfterSeconds,
      scope: "participant_match",
      windowSeconds: 10,
    };
    const response = createRateLimitedTurnResponse({
      rateLimit,
      submissionId,
    });

    observabilityLogger.record({
      blockedForMilliseconds: retryAfterSeconds * 1000,
      eventType: "turn_submission_rate_limited",
      matchId,
      occurredAt: clock.now().toISOString(),
    });

    return finalizeAndPublish({
      eventPayload: buildRateLimitedEvent({
        participantId,
        rateLimit,
        submissionId,
      }),
      matchId,
      outcome: "rejected",
      response,
      submissionId,
    });
  }

  function acceptSubmission({
    canonicalPlayerId,
    lookupResult,
    match,
    matchId,
    participantId,
    receivedAt,
    submissionId,
    turnId,
  }) {
    const evidenceReference = validationEvidenceService.recordAcceptedEvidence({
      acceptedPlayerId: canonicalPlayerId,
      currentPlayerId: match.currentPlayerId,
      qualifyingCandidates: lookupResult.qualifyingCandidates,
      submissionId,
    });
    const validatedAt = clock.now().toISOString();
    const snapshotAfter =
      typeof matchRuntimeService.updateAcceptedMatchState === "function"
        ? matchRuntimeService.updateAcceptedMatchState({
            acceptedPlayerId: canonicalPlayerId,
            evaluatedAt: validatedAt,
            matchId,
          })
        : null;
    const chainEntry = chainService.createEntry({
      acceptedAt: validatedAt,
      canonicalPlayerId,
      match,
      participantId,
    });
    const connectionMetadata =
      connectionMetadataService.recordAcceptedConnectionMetadata({
        acceptedPlayerId: canonicalPlayerId,
        evidenceReference,
        matchId,
        qualifyingCandidates: lookupResult.qualifyingCandidates,
        submissionId,
        turnId,
        validatedAt,
      });
    const connectionExplanation =
      connectionExplanationService.recordAcceptedConnectionExplanation({
        acceptedPlayerId: canonicalPlayerId,
        connectionMetadata,
        evidenceReference,
        matchId,
        qualifyingCandidates: lookupResult.qualifyingCandidates,
        submissionId,
        turnId,
        validatedAt,
      });
    const turnAdvanced = snapshotAfter?.paused !== true;
    const response = {
      body: {
        canonicalPlayerId,
        chainEntryId: chainEntry.entryId,
        connectionExplanation,
        connectionMetadata,
        evidenceSummary: {
          evidenceSource: evidenceReference.evidenceSource,
          gameType: evidenceReference.gameType,
          seasonLabel: evidenceReference.seasonLabel,
          teamDisplayName: evidenceReference.teamDisplayName,
          teamId: evidenceReference.teamId,
        },
        nextParticipantId: snapshotAfter?.nextParticipantId ?? null,
        serverAcceptedAt: receivedAt,
        stateChanged: true,
        submissionId,
        turnAdvanced,
        validationStatus: "accepted",
      },
      status: snapshotAfter ? 202 : 200,
    };
    const eventPayload = buildAcceptedEvent({
      canonicalPlayerId,
      connectionExplanation,
      connectionMetadata,
      participantId,
      responseBody: response.body,
      submissionId,
      turnAdvanced,
    });
    if (connectionMetadata) {
      connectionMetadataChannel.publishAcceptedConnectionMetadata({
        matchId,
        payload: connectionMetadata,
      });
    }
    if (connectionExplanation) {
      connectionExplanationChannel.publishAcceptedConnectionExplanation({
        matchId,
        payload: connectionExplanation,
      });
    }
    turnAvailabilityService.clearUnavailable(matchId, validatedAt);
    uc44ValidationService.clearParticipantContext({
      matchId,
      participantId,
    });
    validationLatencyMetricsService.recordOutcome({
      outcome: "accepted",
      receivedAt,
      submissionId,
      validatedAt,
    });

    const finalizedResult = finalizeAndPublish({
      eventPayload,
      matchId,
      outcome: "accepted",
      response,
      snapshotAfter,
      submissionId,
    });

    chainRealtimeService.publishChainUpdated({
      matchId,
    });
    try {
      spectatorChainUpdatePublisher.publishAcceptedUpdate({
        matchId,
      });
    } catch {
      // Keep gameplay authoritative even if spectator fan-out fails.
    }

    return finalizedResult;
  }

  function validateCanonicalPlayer({
    canonicalPlayerId,
    match,
    matchId,
    participantId,
    receivedAt,
    submissionId,
    submittedPlayerName,
    turnId,
  }) {
    const duplicate = turnDuplicateService.findDuplicate({
      canonicalPlayerId,
      chainPlayerIds: match.chainPlayerIds,
    });

    try {
      const lookupResult = teammateValidationService.findTeammateEvidence({
        currentPlayerId: match.currentPlayerId,
        submittedCanonicalPlayerId: canonicalPlayerId,
      });

      const invalidConnection = lookupResult.qualifyingCandidates.length === 0;
      const connectionUsageCounts = buildAcceptedConnectionUsageCounts(match);
      const exhaustedConnections = listQualifyingConnectionContexts(
        lookupResult.qualifyingCandidates,
      ).filter(
        (context) =>
          (connectionUsageCounts.get(context.key) ?? 0) >=
          CONNECTION_USAGE_LIMIT,
      );
      const powerupBlock = resolveBlockingPolicy(
        match,
        canonicalPlayerId,
        participantId,
        lookupResult.qualifyingCandidates,
        submittedPlayerName,
      );

      if (
        invalidConnection ||
        duplicate ||
        powerupBlock ||
        exhaustedConnections.length > 0
      ) {
        return rejectInvalid({
          canonicalPlayerId,
          errors: [
            ...(exhaustedConnections.length > 0
              ? [createConnectionUsageLimitError(exhaustedConnections)]
              : []),
            ...aggregateValidationErrors({
              canonicalPlayerId,
              currentPlayerName: resolveCurrentPlayerName(match),
              duplicate,
              invalidConnection,
              powerupBlock,
              submittedPlayerName,
              unsupportedLeague:
                (lookupResult.unsupportedLeagueCandidates ?? []).length > 0,
            }),
          ],
          matchId,
          participantId,
          receivedAt,
          submissionId,
        });
      }

      return acceptSubmission({
        canonicalPlayerId,
        lookupResult,
        match,
        matchId,
        participantId,
        receivedAt,
        submissionId,
        submittedPlayerName,
        turnId,
      });
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.errorCode !==
          TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE
      ) {
        throw error;
      }

      return rejectUnavailable({
        matchId,
        participantId,
        submissionId,
      });
    }
  }

  function resolveIdentityAndValidate({
    match,
    matchId,
    participantId,
    receivedAt,
    submissionId,
    submittedCanonicalPlayerId,
    submittedPlayerText,
    turnId,
  }) {
    if (
      typeof submittedCanonicalPlayerId === "string" &&
      submittedCanonicalPlayerId.trim().length > 0
    ) {
      const selectedResolution =
        typeof playerIdentityResolutionService.resolveSelectedCanonicalPlayer ===
        "function"
          ? playerIdentityResolutionService.resolveSelectedCanonicalPlayer({
              currentPlayerId: match.currentPlayerId,
              occurredAt: receivedAt,
              submittedCanonicalPlayerId,
              submittedPlayerText,
            })
          : null;

      if (selectedResolution?.resolutionStatus === "resolved") {
        return validateCanonicalPlayer({
          canonicalPlayerId: selectedResolution.canonicalPlayerId,
          match,
          matchId,
          participantId,
          receivedAt,
          submissionId,
          submittedPlayerName: submittedPlayerText,
          turnId,
        });
      }
    }

    const resolutionResult =
      playerIdentityResolutionService.resolvePlayerIdentity({
        currentPlayerId: match.currentPlayerId,
        occurredAt: receivedAt,
        submittedPlayerText,
      });

    if (resolutionResult.resolutionStatus === "ambiguous_blocked") {
      const response = {
        body: {
          disambiguation: turnInputService.createAmbiguousDisambiguationPayload(
            {
              candidates: resolutionResult.candidates,
              resolvedAt: resolutionResult.resolvedAt,
            },
          ),
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: "ambiguous",
        },
        status: 200,
      };
      const eventPayload = buildAmbiguousEvent({
        disambiguation: response.body.disambiguation,
        participantId,
        submissionId,
      });

      return finalizeAndPublish({
        eventPayload,
        matchId,
        outcome: "blocked_ambiguous_identity",
        response,
        submissionId,
      });
    }

    if (resolutionResult.resolutionStatus === "not_found") {
      const guidance = selectGuidance({
        normalization: normalizePlayerSubmissionText(submittedPlayerText),
        reasonCategory: TURN_REASON_CATEGORY.PLAYER_NOT_FOUND,
      });

      return rejectInvalid({
        canonicalPlayerId: null,
        errors: [
          createTurnValidationError({
            canonicalPlayerId: null,
            message: `Player not found: ${submittedPlayerText}. ${guidance.nextStep}`,
            nextStep: guidance.nextStep,
            nextStepClass: guidance.nextStepClass,
            reasonCategory: TURN_REASON_CATEGORY.PLAYER_NOT_FOUND,
            reasonCode: TURN_REASON_CODE.PLAYER_NOT_RECOGNIZED,
          }),
        ],
        matchId,
        participantId,
        receivedAt,
        submissionId,
        validationStatus: "rejected_no_evidence",
      });
    }

    return validateCanonicalPlayer({
      canonicalPlayerId: resolutionResult.canonicalPlayerId,
      match,
      matchId,
      participantId,
      receivedAt,
      submissionId,
      submittedPlayerName: submittedPlayerText,
      turnId,
    });
  }

  return {
    getEvidenceReference({ actor, matchId, participantId, submissionId }) {
      const { submission } = matchRuntimeService.resolveEvidenceViewer({
        actor,
        matchId,
        participantId,
        submissionId,
      });

      if (submission.outcome !== "accepted") {
        throw new ApiError({
          errorCode: "validation_evidence_not_found",
          message:
            "Evidence references are only available for accepted submissions.",
          status: 404,
        });
      }

      const evidenceReference =
        validationEvidenceService.findBySubmissionId(submissionId);
      if (!evidenceReference) {
        throw new ApiError({
          errorCode: "validation_evidence_not_found",
          message: "No evidence reference exists for this submission.",
          status: 404,
        });
      }

      return {
        body: {
          acceptedPlayerId: evidenceReference.acceptedPlayerId,
          evidenceSource: evidenceReference.evidenceSource,
          gameType: evidenceReference.gameType,
          recordedAt: evidenceReference.recordedAt,
          seasonLabel: evidenceReference.seasonLabel,
          submissionId,
          teamDisplayName: evidenceReference.teamDisplayName,
          teamId: evidenceReference.teamId,
          validationStatus: "accepted",
        },
        status: 200,
      };
    },
    resolveAmbiguousSubmission({
      candidateId,
      matchId,
      participantId,
      submissionId,
    }) {
      const existingSubmission = matchRuntimeService.getSubmission(
        matchId,
        submissionId,
      );
      if (!existingSubmission) {
        throw new ApiError({
          errorCode: "submission_not_found",
          message: `No submission exists for ${submissionId}.`,
          status: 404,
        });
      }

      if (existingSubmission.outcome !== "blocked_ambiguous_identity") {
        return existingSubmission.response;
      }

      const match = matchRuntimeService.assertSubmissionContext({
        matchId,
        participantId,
        turnId: existingSubmission.turnId,
      });
      const rateLimitDecision = submissionRateLimitService.evaluateSubmission({
        matchId,
        playerId: participantId,
        serverTimestamp: clock.now().toISOString(),
        turnId: existingSubmission.turnId,
      });
      if (!rateLimitDecision.allowed) {
        return rejectRateLimited({
          matchId,
          participantId,
          rateLimitDecision,
          submissionId,
        });
      }
      const selectedCandidate =
        turnInputService.resolveCandidateFromDisambiguation({
          candidateId,
          disambiguation: existingSubmission.response?.body?.disambiguation,
        });

      if (!selectedCandidate) {
        return rejectInvalid({
          canonicalPlayerId: null,
          errors: [
            createTurnValidationError({
              message:
                "Select one disambiguation candidate before continuing validation.",
              nextStep:
                "Select one player option from the disambiguation list.",
              nextStepClass: TURN_NEXT_STEP_CLASS.CORRECT_INPUT,
              reasonCategory: TURN_REASON_CATEGORY.RULE_VIOLATION,
              reasonCode: TURN_REASON_CODE.AMBIGUOUS_PLAYER_NAME,
            }),
          ],
          matchId,
          participantId,
          receivedAt: existingSubmission.receivedAt,
          submissionId,
        });
      }

      return validateCanonicalPlayer({
        canonicalPlayerId: selectedCandidate.candidateId,
        match,
        matchId,
        participantId,
        receivedAt: existingSubmission.receivedAt,
        submissionId,
        submittedPlayerName: existingSubmission.submittedPlayerText,
        turnId: existingSubmission.turnId,
      });
    },
    submitConnection({
      matchId,
      participantId,
      submissionId,
      submittedCanonicalPlayerId,
      submittedPlayerText,
      turnId,
    }) {
      const existingSubmission = matchRuntimeService.getSubmission(
        matchId,
        submissionId,
      );
      if (existingSubmission?.response) {
        return existingSubmission.response;
      }

      const match = matchRuntimeService.assertSubmissionContext({
        matchId,
        participantId,
        turnId,
      });
      const receivedAt = clock.now().toISOString();
      const rateLimitDecision = submissionRateLimitService.evaluateSubmission({
        matchId,
        playerId: participantId,
        serverTimestamp: receivedAt,
        turnId,
      });
      const inputValidation =
        turnInputService.validateSubmittedPlayerText(submittedPlayerText);
      const timerState = timerService.ensureTimer({
        matchId,
        turnId,
      });

      if (
        !timerService.isSubmissionBeforeExpiry({
          expiresAt: timerState.expiresAt,
          serverTimestamp: receivedAt,
        })
      ) {
        const timeoutResolution = timeoutResolutionService.resolveTimeout({
          matchId,
          turnId,
        });
        if (
          timeoutResolution?.timeoutResult &&
          timeoutResolution.wasDuplicate !== true
        ) {
          timeoutRealtimeService.publishResolved(
            timeoutResolution.timeoutResult,
          );
        }

        return {
          body: {
            message: "Submission received after timeout expiry.",
            timeoutResult: timeoutResolution?.timeoutResult ?? null,
            validationStatus: "timeout",
          },
          status: 409,
        };
      }

      matchRuntimeService.registerSubmission({
        matchId,
        participantId,
        receivedAt,
        submissionId,
        submittedPlayerText: inputValidation.normalizedText,
        turnId,
      });

      if (!rateLimitDecision.allowed) {
        return rejectRateLimited({
          matchId,
          participantId,
          rateLimitDecision,
          submissionId,
        });
      }

      if (!inputValidation.isValid) {
        return rejectInvalid({
          canonicalPlayerId: null,
          errors: [inputValidation.error],
          matchId,
          participantId,
          receivedAt,
          submissionId,
        });
      }

      if (turnAvailabilityService.shouldBlock(matchId)) {
        return rejectUnavailable({
          matchId,
          participantId,
          submissionId,
        });
      }

      return resolveIdentityAndValidate({
        match,
        matchId,
        participantId,
        receivedAt,
        submissionId,
        submittedCanonicalPlayerId,
        submittedPlayerText: inputValidation.normalizedText,
        turnId,
      });
    },
  };
}
