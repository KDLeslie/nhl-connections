/* Purpose: Orchestrate UC-07 unlimited in-turn guesses with timer ordering, feedback, and anti-spam controls. */
import { createTurnAttempt } from '../models/turnAttempt.js';

const REPEATED_WARNING_TYPE = 'repeat_invalid_guess';

function createPlayerTurnScopeKey({ matchId, playerId, turnId }) {
  return `${matchId}::${turnId}::${playerId}`;
}

function normalizeGuessText(inputText) {
  return typeof inputText === 'string' ? inputText.trim().toLowerCase() : '';
}

function sleep(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function firstValidationMessage(body) {
  if (Array.isArray(body?.errors) && body.errors.length > 0) {
    const firstError = body.errors[0];
    if (firstError && typeof firstError.message === 'string' && firstError.message.trim().length > 0) {
      return firstError.message.trim();
    }
  }

  if (typeof body?.message === 'string' && body.message.trim().length > 0) {
    return body.message.trim();
  }

  return 'Submission rejected.';
}

/**
 * Create the UC-07 turn guess service.
 * @param {{
 *   clock: { now: () => Date },
 *   connectionValidationService: {
 *     submitConnection: (options: {
 *       matchId: string,
 *       participantId: string,
 *       submissionId: string,
 *       submittedPlayerText: string,
 *       turnId: string
 *     }) => { body: Record<string, unknown>, status: number }
 *   },
 *   observabilityLogger?: { record: (event: Record<string, unknown>) => void },
 *   rateLimitService: ReturnType<import('./rateLimitService.js').createRateLimitService>,
 *   timeoutRealtimeService?: ReturnType<import('./timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService?: ReturnType<import('./timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   turnEventsPublisher: ReturnType<import('../events/turnEventsPublisher.js').createTurnEventsPublisher>,
 *   turnTimerService: ReturnType<import('./turnTimerService.js').createTurnTimerService>,
 *   validationFeedbackService: ReturnType<import('./validationFeedbackService.js').createValidationFeedbackService>,
 *   validationDelayMillisecondsResolver?: (options: {
 *     inputText: string,
 *     matchId: string,
 *     playerId: string,
 *     turnId: string
 *   }) => number,
 *   validatingIndicatorMilliseconds?: number
 * }} options
 */
export function createTurnGuessService({
  clock,
  connectionValidationService,
  observabilityLogger = {
    record() {}
  },
  rateLimitService,
  timeoutRealtimeService = {
    publishResolved() {
      return null;
    }
  },
  timeoutResolutionService = {
    resolveTimeout() {
      return null;
    }
  },
  turnEventsPublisher,
  turnTimerService,
  validationFeedbackService,
  validationDelayMillisecondsResolver = () => 0,
  validatingIndicatorMilliseconds = 500
}) {
  const repeatedInvalidCountsByScope = new Map();
  let attemptCounter = 0;

  function nextAttemptId() {
    attemptCounter += 1;
    return `turn-attempt-${attemptCounter}`;
  }

  function markInvalidAttempt({ inputText, matchId, playerId, turnId }) {
    const scope = createPlayerTurnScopeKey({ matchId, playerId, turnId });
    const normalizedInputText = normalizeGuessText(inputText);
    const priorCounts = repeatedInvalidCountsByScope.get(scope) ?? new Map();
    const nextCount = (priorCounts.get(normalizedInputText) ?? 0) + 1;
    priorCounts.set(normalizedInputText, nextCount);
    repeatedInvalidCountsByScope.set(scope, priorCounts);
    return nextCount > 1;
  }

  function clearRepeatedHistory({ matchId, playerId, turnId }) {
    repeatedInvalidCountsByScope.delete(createPlayerTurnScopeKey({ matchId, playerId, turnId }));
  }

  function createRateLimitedResponse({
    attemptId,
    cooldownUntil,
    matchId,
    playerId,
    serverTimestamp,
    turnId
  }) {
    const message = 'Too many guesses in a short time. Please wait for cooldown before retrying.';
    const feedback = validationFeedbackService.formatRateLimitFeedback({
      attemptId,
      createdAt: serverTimestamp,
      message
    });
    createTurnAttempt({
      attemptId,
      inputText: 'rate_limited',
      matchId,
      playerId,
      rejectReason: feedback.message,
      serverTimestamp,
      status: 'rate_limited',
      submittedAt: serverTimestamp,
      turnId,
      warningType: null
    });

    return {
      body: {
        attemptId,
        cooldownUntil,
        message: feedback.message,
        serverTimestamp,
        status: 'rate_limited'
      },
      status: 429
    };
  }

  async function runValidationWithPendingSignal({
    attemptId,
    inputText,
    matchId,
    playerId,
    turnId
  }) {
    const delayMilliseconds = validationDelayMillisecondsResolver({
      inputText,
      matchId,
      playerId,
      turnId
    });
    let pendingSignalTimer = null;
    let pendingSignalPublished = false;

    if (validatingIndicatorMilliseconds > 0) {
      pendingSignalTimer = setTimeout(() => {
        pendingSignalPublished = true;
        const feedback = validationFeedbackService.formatValidatingFeedback({
          attemptId,
          createdAt: clock.now().toISOString()
        });
        turnEventsPublisher.publishValidationPending({
          attemptId,
          matchId,
          serverTimestamp: feedback.createdAt,
          turnId
        });
        observabilityLogger.record({
          eventType: 'turn_guess_validation_delay_exceeded',
          matchId,
          occurredAt: feedback.createdAt
        });
      }, validatingIndicatorMilliseconds);
    }

    try {
      await sleep(delayMilliseconds);
      return connectionValidationService.submitConnection({
        matchId,
        participantId: playerId,
        submissionId: attemptId,
        submittedPlayerText: inputText,
        turnId
      });
    } finally {
      if (pendingSignalTimer !== null) {
        clearTimeout(pendingSignalTimer);
      }
      if (pendingSignalPublished) {
        turnEventsPublisher.publishTimerTick({
          matchId,
          remainingMs: turnTimerService.ensureTurnTimer({ matchId, turnId }).remainingMs,
          serverTimestamp: clock.now().toISOString(),
          turnId
        });
      }
    }
  }

  return {
    async submitGuess({ inputText, matchId, playerId, turnId }) {
      const attemptId = nextAttemptId();
      const serverTimestamp = clock.now().toISOString();
      const timerState = turnTimerService.ensureTurnTimer({
        matchId,
        startedAt: serverTimestamp,
        turnId
      });

      if (!turnTimerService.isSubmissionBeforeExpiry({
        expiresAt: timerState.expiresAt,
        serverTimestamp
      })) {
        const timeoutResolution = timeoutResolutionService.resolveTimeout({
          matchId,
          turnId
        });
        if (timeoutResolution?.timeoutResult && timeoutResolution.wasDuplicate !== true) {
          timeoutRealtimeService.publishResolved(timeoutResolution.timeoutResult);
        }
        const feedback = validationFeedbackService.formatRejectionFeedback({
          attemptId,
          createdAt: serverTimestamp,
          message: 'Turn timer expired before this guess was accepted.',
          repeatedGuess: false
        });
        turnEventsPublisher.publishRejected({
          attemptId,
          displayMode: feedback.displayMode,
          matchId,
          reason: feedback.message,
          serverTimestamp,
          turnId
        });
        turnEventsPublisher.publishTimerTick({
          matchId,
          remainingMs: 0,
          serverTimestamp,
          turnId
        });

        return {
          body: {
            attemptId,
            reason: feedback.message,
            serverTimestamp,
            status: 'rejected',
            timeoutResult: timeoutResolution?.timeoutResult ?? null,
            warningType: null
          },
          status: 200
        };
      }

      const rateLimitDecision = rateLimitService.evaluateSubmission({
        matchId,
        playerId,
        serverTimestamp,
        turnId
      });
      if (!rateLimitDecision.allowed) {
        observabilityLogger.record({
          eventType: 'turn_guess_rate_limit_activated',
          matchId,
          occurredAt: serverTimestamp
        });
        turnEventsPublisher.publishRateLimited({
          cooldownUntil: rateLimitDecision.cooldownUntil,
          matchId,
          message: 'Too many guesses in a short time. Please wait for cooldown before retrying.',
          playerId,
          serverTimestamp,
          turnId
        });
        turnEventsPublisher.publishTimerTick({
          matchId,
          remainingMs: timerState.remainingMs,
          serverTimestamp,
          turnId
        });

        return createRateLimitedResponse({
          attemptId,
          cooldownUntil: rateLimitDecision.cooldownUntil,
          matchId,
          playerId,
          serverTimestamp,
          turnId
        });
      }

      const validationResult = await runValidationWithPendingSignal({
        attemptId,
        inputText,
        matchId,
        playerId,
        turnId
      });

      if (validationResult.status === 202 && validationResult.body?.validationStatus === 'accepted') {
        createTurnAttempt({
          attemptId,
          inputText,
          matchId,
          playerId,
          serverTimestamp,
          status: 'accepted',
          submittedAt: serverTimestamp,
          turnId
        });
        clearRepeatedHistory({ matchId, playerId, turnId });
        turnEventsPublisher.publishAccepted({
          attemptId,
          matchId,
          nextPlayerId: validationResult.body.nextParticipantId ?? null,
          serverTimestamp,
          turnId
        });
        turnEventsPublisher.publishTimerTick({
          matchId,
          remainingMs: timerState.remainingMs,
          serverTimestamp,
          turnId
        });

        return {
          body: {
            attemptId,
            reason: null,
            serverTimestamp,
            status: 'accepted',
            warningType: null
          },
          status: 200
        };
      }

      const repeatedGuess = markInvalidAttempt({
        inputText,
        matchId,
        playerId,
        turnId
      });
      const feedback = validationFeedbackService.formatRejectionFeedback({
        attemptId,
        createdAt: serverTimestamp,
        message: firstValidationMessage(validationResult.body),
        repeatedGuess
      });
      createTurnAttempt({
        attemptId,
        inputText,
        matchId,
        playerId,
        rejectReason: feedback.message,
        serverTimestamp,
        status: 'rejected',
        submittedAt: serverTimestamp,
        turnId,
        warningType: repeatedGuess ? REPEATED_WARNING_TYPE : null
      });
      turnEventsPublisher.publishRejected({
        attemptId,
        displayMode: feedback.displayMode,
        matchId,
        reason: feedback.message,
        serverTimestamp,
        turnId
      });
      turnEventsPublisher.publishTimerTick({
        matchId,
        remainingMs: timerState.remainingMs,
        serverTimestamp,
        turnId
      });

      return {
        body: {
          attemptId,
          reason: feedback.message,
          serverTimestamp,
          status: 'rejected',
          warningType: repeatedGuess ? REPEATED_WARNING_TYPE : null
        },
        status: 200
      };
    }
  };
}
